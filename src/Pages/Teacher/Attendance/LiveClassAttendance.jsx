import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import {
    listAttendanceApi,
    listMyAttendanceClassesApi,
    upsertAttendanceApi,
} from '../../../services/attendanceApi'

const STATUSES = ['Present', 'Absent', 'Late', 'Holiday', 'Half Day', 'Leave', 'OD']

const todayIso = () => {
    const now = new Date()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${now.getFullYear()}-${month}-${day}`
}

/**
 * Class attendance against the server (FN and AN). Teacher, coordinator and admin
 * share this screen. Students are never given the class list.
 */
const LiveClassAttendance = () => {
    const [date, setDate] = useState(todayIso)
    const [session, setSession] = useState('FN')
    const [classes, setClasses] = useState([])
    const [classKey, setClassKey] = useState('')
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false
        listMyAttendanceClassesApi(date)
            .then((data) => {
                if (cancelled) return
                const list = []
                for (const item of data.classes || []) {
                    const sections = Array.isArray(item.sections) && item.sections.length ? item.sections : [item.section || '']
                    for (const section of sections) {
                        list.push({ className: item.className, section: section || '' })
                    }
                }
                setClasses(list)
                setClassKey((current) => {
                    if (current && list.some((item) => `${item.className}|${item.section || ''}` === current)) return current
                    const first = list[0]
                    return first ? `${first.className}|${first.section || ''}` : ''
                })
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Could not load your classes.')
            })
        return () => {
            cancelled = true
        }
    }, [date])

    const selected = useMemo(() => {
        const [className, section = ''] = classKey.split('|')
        return classes.find((item) => item.className === className && (item.section || '') === section) || null
    }, [classKey, classes])

    // Only the newest roster request may update the screen; a slow earlier answer (e.g. the morning
    // list after switching to afternoon) must never replace the list the teacher is looking at.
    const latestRequest = useRef(0)

    const loadRoster = useCallback(async () => {
        const requestId = ++latestRequest.current
        if (!selected?.className) {
            setRows([])
            setLoading(false)
            return
        }
        setLoading(true)
        setError('')
        setRows([])
        try {
            const roster = await listAttendanceApi({
                date,
                className: selected.className,
                section: selected.section || '',
                session,
                roster: true,
            })
            if (requestId !== latestRequest.current) return
            // savedStatus is what the server holds ('' = not marked yet); only unmarked or edited rows are sent.
            setRows(roster.map((row) => ({
                ...row,
                savedStatus: row.attendanceStatus || '',
                attendanceStatus: row.attendanceStatus || 'Present',
            })))
        } catch (err) {
            if (requestId !== latestRequest.current) return
            setError(err.message || 'Could not load the class roster.')
            setRows([])
        } finally {
            if (requestId === latestRequest.current) setLoading(false)
        }
    }, [date, selected, session])

    useEffect(() => {
        loadRoster()
    }, [loadRoster])

    const save = async () => {
        if (!selected?.className || !rows.length) return
        const changed = rows.filter((row) => (row.attendanceStatus || 'Present') !== (row.savedStatus || ''))
        if (!changed.length) {
            toast.info('Nothing to save: every student is already marked for this session.')
            return
        }
        setSaving(true)
        try {
            await upsertAttendanceApi({
                date,
                className: selected.className,
                section: selected.section || null,
                session,
                marks: changed.map((row) => ({
                    studentId: row.studentId,
                    status: row.attendanceStatus || 'Present',
                    session,
                })),
            })
            toast.success(`Attendance saved for ${session === 'FN' ? 'morning' : 'afternoon'}.`)
            await loadRoster()
        } catch (err) {
            toast.error(err.message || 'Could not save attendance.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
            <div>
                <h2 className='text-xl font-semibold text-[#0C1E5B]'>Class attendance</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    Two sessions a day: morning (FN) and afternoon (AN). Saved on the server for this class.
                </p>
            </div>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-3'>
                <label className='text-sm text-[#667085] flex flex-col gap-1'>
                    Date
                    <input type='date' value={date} onChange={(e) => setDate(e.target.value)} className='border border-[#D9D9D9] rounded-md px-2 py-2 text-[#1E1E1E]' />
                </label>
                <label className='text-sm text-[#667085] flex flex-col gap-1'>
                    Session
                    <select value={session} onChange={(e) => setSession(e.target.value)} className='border border-[#D9D9D9] rounded-md px-2 py-2 text-[#1E1E1E] bg-white'>
                        <option value='FN'>Morning (FN)</option>
                        <option value='AN'>Afternoon (AN)</option>
                    </select>
                </label>
                <label className='text-sm text-[#667085] flex flex-col gap-1 md:col-span-2'>
                    Class
                    <select value={classKey} onChange={(e) => setClassKey(e.target.value)} className='border border-[#D9D9D9] rounded-md px-2 py-2 text-[#1E1E1E] bg-white'>
                        {!classes.length && <option value=''>No class allocated</option>}
                        {classes.map((item) => {
                            const key = `${item.className}|${item.section || ''}`
                            return (
                                <option key={key} value={key}>
                                    {item.className}{item.section ? ` - ${item.section}` : ''}
                                </option>
                            )
                        })}
                    </select>
                </label>
            </div>
            {error && <p className='text-sm text-[#F44336]'>{error}</p>}
            {loading ? (
                <p className='text-sm text-[#667085]'>Loading roster…</p>
            ) : rows.length === 0 ? (
                <p className='text-sm text-[#667085]'>No students in this class for the selected session.</p>
            ) : (
                <div className='overflow-x-auto'>
                    <table className='min-w-full text-sm'>
                        <thead>
                            <tr className='text-left text-[#667085] border-b border-[#E5E7EB]'>
                                <th className='py-2 pr-3'>Roll</th>
                                <th className='py-2 pr-3'>Student</th>
                                <th className='py-2 pr-3'>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.studentId} className='border-b border-[#F3F4F6]'>
                                    <td className='py-2 pr-3'>{row.rollNumber || '—'}</td>
                                    <td className='py-2 pr-3'>{row.studentName}</td>
                                    <td className='py-2 pr-3'>
                                        <select
                                            value={row.attendanceStatus || 'Present'}
                                            onChange={(e) => {
                                                const status = e.target.value
                                                setRows((current) => current.map((item) => (
                                                    item.studentId === row.studentId ? { ...item, attendanceStatus: status } : item
                                                )))
                                            }}
                                            className='border border-[#D9D9D9] rounded-md px-2 py-1 bg-white'
                                        >
                                            {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                                        </select>
                                        {!row.savedStatus && (
                                            <span className='ml-2 text-xs text-[#B54708]'>Not marked yet</span>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <button
                type='button'
                disabled={saving || !rows.length}
                onClick={save}
                className='text-sm px-4 py-2 rounded-md bg-[#515DEF] text-white disabled:opacity-50'
            >
                {saving ? 'Saving…' : 'Save attendance'}
            </button>
        </section>
    )
}

export default LiveClassAttendance
