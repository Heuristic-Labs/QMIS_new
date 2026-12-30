import React, { Fragment, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import IntegrationNotice from '../ui/IntegrationNotice'
import { StatusBadge } from '../demoDomain/statusBadge'
import {
    getBiometricRows,
    hydrateBiometricFromApi,
    overrideAttendance,
} from '../demoDomain/biometric'
import { canUseOpsApi } from '../../services/opsApi'
import { canUseEsslApi, listEsslDayStatusApi, listEsslPunchesApi } from '../../services/esslApi'
import { runAttendanceSyncApi } from '../../services/attendanceApi'
import { useAuth } from '../../context/AuthContext'

const inputClass = 'border border-[#D9D9D9] rounded-md px-3 py-2 text-sm w-full'
const PAGE_SIZE = 25

const roleCodeOf = (role) => String(role || '').toLowerCase().replace(/[^a-z]/g, '')

/**
 * Live biometric punches from the campus ops collection.
 * Device sync → attendance conversion is admin/HR only.
 */
export default function BiometricAttendancePage({ canOverride = false }) {
    const { role } = useAuth()
    const roleCode = roleCodeOf(role)
    const canRunSync = ['admin', 'superadmin', 'managingdirector', 'hr', 'humanresources'].includes(roleCode)
    const usePunchTable = canRunSync && canUseEsslApi()
    const api = canUseOpsApi()

    const [rows, setRows] = useState([])
    const [punches, setPunches] = useState([])
    const [punchMeta, setPunchMeta] = useState({ total: 0, page: 1, pages: 1 })
    const [dayMeta, setDayMeta] = useState({ total: 0, page: 1, pages: 1 })
    const [expandedDayId, setExpandedDayId] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [lastSync, setLastSync] = useState('')
    const [reason, setReason] = useState('Official duty')
    const [syncing, setSyncing] = useState(false)
    const [query, setQuery] = useState('')
    const [mappingStatus, setMappingStatus] = useState('')
    const [punchDate, setPunchDate] = useState('')
    const [page, setPage] = useState(1)
    const [dayPage, setDayPage] = useState(1)

    const reload = async (nextPage = page, nextDayPage = dayPage) => {
        setLoading(true)
        setError('')
        try {
            if (usePunchTable) {
                const data = await listEsslPunchesApi({
                    q: query,
                    mappingStatus,
                    date: punchDate,
                    page: nextPage,
                    pageSize: PAGE_SIZE,
                })
                setPunches(Array.isArray(data?.items) ? data.items : [])
                setPunchMeta({
                    total: data?.total ?? 0,
                    page: data?.page ?? nextPage,
                    pages: data?.pages ?? 1,
                })
                const days = await listEsslDayStatusApi({
                    q: query,
                    mappingStatus,
                    date: punchDate,
                    page: nextDayPage,
                    pageSize: PAGE_SIZE,
                })
                setRows(Array.isArray(days?.items) ? days.items : [])
                setDayMeta({
                    total: days?.total ?? 0,
                    page: days?.page ?? 1,
                    pages: days?.pages ?? 1,
                })
                setLastSync(data?.items?.[0]?.punchedAt || '')
            } else if (api) {
                const ok = await hydrateBiometricFromApi()
                if (!ok) {
                    setError('Biometric punches could not be loaded from the server.')
                    setRows([])
                    return
                }
                const next = getBiometricRows()
                setRows(next)
                setLastSync(next[0]?.lastSync || next[0]?.changedAt || '')
            } else {
                const next = getBiometricRows()
                setRows(next)
                setLastSync(next[0]?.lastSync || next[0]?.changedAt || '')
            }
        } catch (err) {
            setError(err?.message || 'Biometric punches could not be loaded.')
            setRows([])
            setPunches([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        reload(1)
        setPage(1)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [api, usePunchTable])

    const refresh = async () => {
        await reload(page)
        toast.success('Biometric punches refreshed from the server.')
    }

    const applyFilters = async (event) => {
        event.preventDefault()
        setPage(1)
        setDayPage(1)
        await reload(1, 1)
    }

    const goToPage = async (nextPage) => {
        setPage(nextPage)
        await reload(nextPage)
    }

    const convertToAttendance = async () => {
        if (!canRunSync) {
            toast.info('Only Admin or HR can convert biometric punches into attendance.')
            return
        }
        setSyncing(true)
        try {
            const summary = await runAttendanceSyncApi({})
            setLastSync(new Date().toISOString())
            toast.success(
                `Attendance sync finished. Students created ${summary?.students?.created ?? 0}, updated ${summary?.students?.updated ?? 0}.`,
            )
            await reload(page)
        } catch (err) {
            toast.error(err?.message || 'Attendance sync failed.')
        } finally {
            setSyncing(false)
        }
    }

    const override = async (id, status) => {
        if (!canOverride) return
        if (!reason.trim()) {
            toast.error('A reason is required for an override.')
            return
        }
        const result = await overrideAttendance(id, status, 'Class Mentor', reason.trim())
        if (!result?.success) {
            toast.error(result?.message || 'Override could not be saved.')
            return
        }
        setRows(result.rows || getBiometricRows())
        toast.success(`Final status set to ${status}.`)
    }

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold'>Biometric attendance</h2>
                <IntegrationNotice
                    state={api || usePunchTable ? 'connected' : 'demo'}
                    title={api || usePunchTable ? 'Campus biometric punches' : 'Local biometric store'}
                    description={
                        api || usePunchTable
                            ? `Live path: the school PC sync agent reads eTimeTrackLite and sends punches to QMIS. Devices stay pointed at eTimeTrackLite. ADMS stays off. Last refresh: ${
                                lastSync ? new Date(lastSync).toLocaleString() : 'Not refreshed yet'
                            }. Admin/HR: map device PINs first, then Convert punches → attendance.`
                            : 'API mode is off. Showing local rows only.'
                    }
                    className='mt-3'
                />
                {error ? <p className='text-sm text-rose-600 mt-2'>{error}</p> : null}
                <div className='mt-3 flex flex-wrap gap-2'>
                    <button
                        type='button'
                        onClick={refresh}
                        disabled={loading}
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                    >
                        Refresh punches
                    </button>
                    {canRunSync ? (
                        <button
                            type='button'
                            onClick={convertToAttendance}
                            disabled={syncing}
                            className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                        >
                            {syncing ? 'Converting…' : 'Convert punches → attendance'}
                        </button>
                    ) : (
                        <p className='text-xs text-slate-500 self-center'>
                            Punch → attendance conversion is Admin / HR only. Use Class Attendance to mark your roster.
                        </p>
                    )}
                </div>
                {canOverride && (
                    <label className='block mt-3 text-sm'>Override reason
                        <input
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            className={`${inputClass} mt-1 max-w-md`}
                        />
                    </label>
                )}
            </div>

            {usePunchTable ? (
                <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                    <form onSubmit={applyFilters} className='mb-3 grid grid-cols-1 md:grid-cols-4 gap-2'>
                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder='Search PIN, serial, ERP code or name'
                            className={inputClass}
                        />
                        <select
                            value={mappingStatus}
                            onChange={(event) => setMappingStatus(event.target.value)}
                            className={inputClass}
                        >
                            <option value=''>All mapping statuses</option>
                            <option value='mapped'>Mapped</option>
                            <option value='pending'>Pending mapping</option>
                        </select>
                        <input
                            type='date'
                            value={punchDate}
                            onChange={(event) => setPunchDate(event.target.value)}
                            className={inputClass}
                        />
                        <button
                            type='submit'
                            className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer'
                        >
                            Apply filters
                        </button>
                    </form>
                    {loading ? (
                        <p className='text-sm text-slate-500'>Loading biometric punches…</p>
                    ) : (
                        <>
                            <table className='w-full text-sm'>
                                <thead className='text-xs bg-[#EDEEF5]'>
                                    <tr>
                                        {['Device PIN', 'Machine serial', 'ERP code', 'Employee name', 'Timestamp', 'Direction', 'Mapping status'].map((label) => (
                                            <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {punches.length === 0 ? (
                                        <tr>
                                            <td colSpan={7} className='px-2 py-6 text-center text-slate-400'>
                                                No biometric punches match this filter.
                                            </td>
                                        </tr>
                                    ) : (
                                        punches.map((row) => (
                                            <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                                <td className='px-2 py-3 font-mono'>{row.deviceUserId || row.biometricPin || '—'}</td>
                                                <td className='px-2 py-3'>{row.deviceSerial || '—'}</td>
                                                <td className='px-2 py-3'>{row.erpCode || '—'}</td>
                                                <td className='px-2 py-3'>{row.employeeName || 'Unresolved'}</td>
                                                <td className='px-2 py-3'>{row.punchedAt ? new Date(row.punchedAt.replace(' ', 'T')).toLocaleString() : '—'}</td>
                                                <td className='px-2 py-3'>{row.direction || 'Unknown'}</td>
                                                <td className='px-2 py-3'>
                                                    <StatusBadge status={row.mappingStatus === 'mapped' ? 'Mapped' : 'Pending mapping'} />
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                            <div className='mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600'>
                                <p>{punchMeta.total} raw punches</p>
                                <div className='flex gap-2'>
                                    <button
                                        type='button'
                                        disabled={page <= 1 || loading}
                                        onClick={() => goToPage(page - 1)}
                                        className='border border-[#D9D9D9] rounded-md px-3 py-1 disabled:opacity-50 cursor-pointer'
                                    >
                                        Previous
                                    </button>
                                    <span>Page {punchMeta.page} of {punchMeta.pages}</span>
                                    <button
                                        type='button'
                                        disabled={page >= punchMeta.pages || loading}
                                        onClick={() => goToPage(page + 1)}
                                        className='border border-[#D9D9D9] rounded-md px-3 py-1 disabled:opacity-50 cursor-pointer'
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            ) : null}

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                {usePunchTable ? <h3 className='text-base font-semibold mb-3'>Day status and override</h3> : null}
                {loading && !usePunchTable ? (
                    <p className='text-sm text-slate-500'>Loading biometric punches…</p>
                ) : usePunchTable ? (
                    <>
                        <table className='w-full text-sm'>
                            <thead className='text-xs bg-[#EDEEF5]'>
                                <tr>
                                    {['Person', 'Date', 'First punch', 'Last punch', 'Total punches', 'Mapping status', 'Biometric status', 'Final status', 'History', canOverride ? 'Override' : '']
                                        .filter(Boolean)
                                        .map((label) => (
                                            <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                        ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={canOverride ? 10 : 9} className='px-2 py-6 text-center text-slate-400'>
                                            No biometric punches on the server yet.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => (
                                        <Fragment key={row.id || `${row.deviceUserId}-${row.date}`}>
                                            <tr className='border-b border-[#f2f4f7]'>
                                                <td className='px-2 py-3'>
                                                    <div className='font-medium text-slate-800'>{row.person || row.employeeName || 'Unresolved'}</div>
                                                    <div className='text-[11px] text-slate-400'>
                                                        {[row.erpCode, row.deviceUserId && `PIN ${row.deviceUserId}`, row.kind].filter(Boolean).join(' · ')}
                                                    </div>
                                                </td>
                                                <td className='px-2 py-3'>{row.date || '—'}</td>
                                                <td className='px-2 py-3'>{row.firstPunchAt || '—'}</td>
                                                <td className='px-2 py-3'>{row.lastPunchAt || '—'}</td>
                                                <td className='px-2 py-3'>{row.punchCount ?? 0}</td>
                                                <td className='px-2 py-3'>
                                                    <StatusBadge status={row.mappingStatus === 'mapped' ? 'Mapped' : 'Pending mapping'} />
                                                </td>
                                                <td className='px-2 py-3'><StatusBadge status={row.biometricStatus || '—'} /></td>
                                                <td className='px-2 py-3'><StatusBadge status={row.finalStatus || row.biometricStatus || '—'} /></td>
                                                <td className='px-2 py-3'>
                                                    <button
                                                        type='button'
                                                        className='text-xs border border-[#515DEF] text-[#515DEF] rounded px-2 py-1 cursor-pointer'
                                                        onClick={() => setExpandedDayId(expandedDayId === row.id ? '' : row.id)}
                                                    >
                                                        {expandedDayId === row.id ? 'Hide punches' : 'Show punches'}
                                                    </button>
                                                </td>
                                                {canOverride && (
                                                    <td className='px-2 py-3'>
                                                        <div className='flex gap-1 flex-wrap'>
                                                            {['Present', 'Absent', 'Half Day', 'OD'].map((status) => (
                                                                <button
                                                                    key={status}
                                                                    type='button'
                                                                    onClick={() => override(row.id, status)}
                                                                    className='text-xs border border-[#515DEF] text-[#515DEF] rounded px-2 py-1 cursor-pointer'
                                                                >
                                                                    {status}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                            {expandedDayId === row.id ? (
                                                <tr className='bg-[#F8F9FC]'>
                                                    <td colSpan={canOverride ? 10 : 9} className='px-4 py-3'>
                                                        <table className='w-full text-xs'>
                                                            <thead>
                                                                <tr>
                                                                    {['Timestamp', 'Direction', 'Machine serial', 'Mapping status'].map((label) => (
                                                                        <th key={label} className='px-2 py-2 text-left'>{label}</th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {(row.punches || []).map((punch) => (
                                                                    <tr key={punch.id || punch.punchedAt}>
                                                                        <td className='px-2 py-1'>{punch.punchedAt || '—'}</td>
                                                                        <td className='px-2 py-1'>{punch.direction || 'Unknown'}</td>
                                                                        <td className='px-2 py-1'>{punch.deviceSerial || '—'}</td>
                                                                        <td className='px-2 py-1'>{punch.mappingStatus === 'mapped' ? 'Mapped' : 'Pending mapping'}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </td>
                                                </tr>
                                            ) : null}
                                        </Fragment>
                                    ))
                                )}
                            </tbody>
                        </table>
                        <div className='mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600'>
                            <p>{dayMeta.total} day rows from stored raw punches. Convert punches → attendance is a separate HR action.</p>
                            <div className='flex gap-2'>
                                <button
                                    type='button'
                                    disabled={dayPage <= 1 || loading}
                                    onClick={async () => {
                                        const next = dayPage - 1
                                        setDayPage(next)
                                        await reload(page, next)
                                    }}
                                    className='border border-[#D9D9D9] rounded-md px-3 py-1 disabled:opacity-50 cursor-pointer'
                                >
                                    Previous
                                </button>
                                <span>Page {dayMeta.page} of {dayMeta.pages}</span>
                                <button
                                    type='button'
                                    disabled={dayPage >= dayMeta.pages || loading}
                                    onClick={async () => {
                                        const next = dayPage + 1
                                        setDayPage(next)
                                        await reload(page, next)
                                    }}
                                    className='border border-[#D9D9D9] rounded-md px-3 py-1 disabled:opacity-50 cursor-pointer'
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['Person', 'Date', 'Punch', 'Biometric status', 'Final status', 'Changed by', 'Reason', canOverride ? 'Override' : '']
                                    .filter(Boolean)
                                    .map((label) => (
                                        <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                    ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={canOverride ? 8 : 7} className='px-2 py-6 text-center text-slate-400'>
                                        No biometric punches on the server yet.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                        <td className='px-2 py-3'>
                                            <div className='font-medium text-slate-800'>{row.person}</div>
                                            <div className='text-[11px] text-slate-400'>
                                                {[row.role, row.grade && `Gr ${row.grade}`, row.section].filter(Boolean).join(' · ')}
                                            </div>
                                        </td>
                                        <td className='px-2 py-3'>{row.date || '—'}</td>
                                        <td className='px-2 py-3'>
                                            {row.punchTime
                                                || [row.morningCheckIn, row.afternoonCheckIn].filter(Boolean).join(' / ')
                                                || '—'}
                                        </td>
                                        <td className='px-2 py-3'><StatusBadge status={row.biometricStatus || row.dayStatus} /></td>
                                        <td className='px-2 py-3'><StatusBadge status={row.finalStatus || row.dayStatus} /></td>
                                        <td className='px-2 py-3'>{row.changedBy || '—'}</td>
                                        <td className='px-2 py-3'>{row.reason || '—'}</td>
                                        {canOverride && (
                                            <td className='px-2 py-3'>
                                                <div className='flex gap-1 flex-wrap'>
                                                    {['Present', 'Absent', 'Half Day', 'OD'].map((status) => (
                                                        <button
                                                            key={status}
                                                            type='button'
                                                            onClick={() => override(row.id, status)}
                                                            className='text-xs border border-[#515DEF] text-[#515DEF] rounded px-2 py-1 cursor-pointer'
                                                        >
                                                            {status}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    )
}
