'use no memo'
import React, { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { getAllEnrolledStudents, hydrateEnrolledStudentsFromApi } from '../../../Common/StudentDatabase/enrolledStudentsData'
import { DataTable } from '../../../Common/ui'
import { useAuth } from '../../../context/AuthContext'
import {
    employeeName,
    getConcessions,
    getEmployees,
    getHrHydrateError,
    isHrRemoteReady,
    nextId,
    saveConcessions,
} from '../domain/hrStore'
import { HR_KEYS } from '../domain/hrStorage'
import { formatInr } from '../domain/payrollCalculations'
import { Badge, Modal, PrimaryButton, PageIntro, TableWrap, inputClass } from '../components/HrUi'
import { useHrTick } from '../components/hrUiState'
import { pushHrKey } from '../../../services/hrApi'

const flushConcessions = async (rows) => {
    saveConcessions(rows)
    await pushHrKey(HR_KEYS.concessions, rows)
}

const ChildConcession = () => {
    const tick = useHrTick()
    const { name, email } = useAuth()
    const actorName = name || email || 'HR'
    const rows = useMemo(() => {
        void tick
        if (!isHrRemoteReady()) return []
        try {
            return getConcessions()
        } catch {
            return []
        }
    }, [tick])
    const employees = useMemo(() => {
        void tick
        if (!isHrRemoteReady()) return []
        try {
            return getEmployees()
        } catch {
            return []
        }
    }, [tick])
    const [students, setStudents] = useState(() => getAllEnrolledStudents())
    const [studentsError, setStudentsError] = useState('')
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState(null)
    const hrError = getHrHydrateError()

    useEffect(() => {
        let alive = true
        hydrateEnrolledStudentsFromApi()
            .then((list) => { if (alive) setStudents(Array.isArray(list) ? list : []) })
            .catch((error) => { if (alive) setStudentsError(error?.message || 'Students could not be loaded.') })
        return () => { alive = false }
    }, [])

    const save = async (event) => {
        event.preventDefault()
        if (saving) return
        if (!isHrRemoteReady()) return toast.error(hrError || 'HR API is not ready.')
        const student = students.find((item) => item.id === form.studentId)
        const percent = Number(form.percent)
        const amount = Number(form.amount)
        if (!form.employeeId || !student) return toast.error('Select an enrolled student and employee.')
        if (!(percent >= 0 && percent <= 100) || !(amount >= 0)) return toast.error('Enter a valid percentage and amount.')
        const admissionNumber = String(student.admissionNumber || student.admissionNo || '').trim()
        if (!admissionNumber) {
            return toast.error('Selected student has no admission number. Finance cannot match the concession.')
        }
        const record = {
            id: nextId('CON-2026', rows),
            employeeId: form.employeeId,
            studentId: student.id,
            studentName: student.name,
            relationship: form.relationship,
            admissionNumber,
            className: student.className || form.className,
            academicYear: '2026-27',
            type: form.type || 'Staff Child Tuition',
            percent,
            amount,
            from: form.from,
            to: form.to,
            status: 'Pending',
            approvedBy: '',
        }
        setSaving(true)
        try {
            await flushConcessions([record, ...getConcessions()])
            toast.success('Concession saved as Pending. Approve it before Account Head can apply it to fees.')
            setForm(null)
        } catch (error) {
            toast.error(error?.message || 'Could not save concession to the server.')
        } finally {
            setSaving(false)
        }
    }

    const setStatus = async (row, status) => {
        if (saving || !isHrRemoteReady()) return
        setSaving(true)
        try {
            const next = getConcessions().map((item) => (
                item.id === row.id
                    ? {
                        ...item,
                        status,
                        approvedBy: status === 'Approved' ? actorName : item.approvedBy || '',
                    }
                    : item
            ))
            await flushConcessions(next)
            toast.success(status === 'Approved'
                ? 'Concession approved on the server. Account Head can Apply HR concessions now.'
                : `Concession marked ${status}.`)
        } catch (error) {
            toast.error(error?.message || 'Could not update concession status.')
        } finally {
            setSaving(false)
        }
    }

    const columns = [
        { key: 'employeeId', label: 'Employee', required: true, render: (row) => employeeName(row.employeeId) },
        { key: 'studentName', label: 'Student', required: true },
        { key: 'admissionNumber', label: 'Admission' },
        { key: 'type', label: 'Type', render: (row) => `${row.type} · ${row.percent}%` },
        { key: 'amount', label: 'Amount', render: (row) => formatInr(row.amount) },
        { key: 'status', label: 'Status', render: (row) => <Badge value={row.status} /> },
        {
            key: 'actions',
            label: 'Actions',
            render: (row) => (
                <div className='flex flex-wrap gap-2'>
                    {String(row.status || '').toLowerCase() === 'pending' ? (
                        <>
                            <button
                                type='button'
                                disabled={saving}
                                onClick={() => setStatus(row, 'Approved')}
                                className='rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer'
                            >
                                Approve
                            </button>
                            <button
                                type='button'
                                disabled={saving}
                                onClick={() => setStatus(row, 'Rejected')}
                                className='rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer'
                            >
                                Reject
                            </button>
                        </>
                    ) : (
                        <span className='text-xs text-[#667085]'>{row.approvedBy || '—'}</span>
                    )}
                </div>
            ),
        },
    ]

    return (
        <section>
            {studentsError && (
                <p role='alert' className='mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700'>
                    {studentsError}
                </p>
            )}
            <PageIntro text={
                students.length
                    ? 'Create a staff-child concession, then Approve it here. Account Head → Apply HR concessions only reads Approved rows from the server (matched by admission number).'
                    : 'No enrolled students are available. Complete an admission and enrolment before creating a staff-child concession.'
            }
            />
            <TableWrap
                title='Employee Child Concession'
                action={students.length ? (
                    <PrimaryButton
                        onClick={() => setForm({
                            employeeId: employees[0]?.id || '',
                            studentId: students[0]?.id || '',
                            relationship: 'Son',
                            className: students[0]?.className || '',
                            type: 'Staff Child Tuition',
                            percent: 25,
                            amount: 10000,
                            from: '2026-04-01',
                            to: '2027-03-31',
                        })}
                    >
                        Add concession
                    </PrimaryButton>
                ) : (
                    <button type='button' disabled className='rounded-md bg-[#E4E7EC] px-4 py-2 text-sm text-[#667085]'>
                        Add unavailable
                    </button>
                )}
            >
                <DataTable
                    caption='Employee child concession register'
                    rows={rows}
                    columns={columns}
                    rowKey='id'
                    emptyTitle='No child concessions found'
                    emptyDescription='Add a concession for an enrolled student, then Approve it before Finance can apply it.'
                />
            </TableWrap>
            {form && (
                <Modal title='Concession' onClose={() => (!saving ? setForm(null) : undefined)}>
                    <form onSubmit={save} className='grid gap-3'>
                        <select
                            className={inputClass}
                            value={form.employeeId}
                            onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                        >
                            {employees.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                        <select
                            className={inputClass}
                            value={form.studentId || ''}
                            onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                        >
                            <option value=''>No enrolled student selected</option>
                            {students.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.name} · {item.admissionNumber || item.admissionNo || 'no admission no'}
                                </option>
                            ))}
                        </select>
                        {['relationship', 'className', 'type', 'percent', 'amount', 'from', 'to'].map((key) => (
                            <input
                                key={key}
                                className={inputClass}
                                placeholder={key}
                                value={form[key]}
                                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                            />
                        ))}
                        <button
                            type='submit'
                            disabled={saving}
                            className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 cursor-pointer disabled:opacity-50'
                        >
                            {saving ? 'Saving…' : 'Save as Pending'}
                        </button>
                    </form>
                </Modal>
            )}
        </section>
    )
}

export default ChildConcession
