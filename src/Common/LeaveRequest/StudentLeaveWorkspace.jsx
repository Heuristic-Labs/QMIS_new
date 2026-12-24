import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import {
    DataTable,
    DataToolbar,
    IntegrationNotice,
    PageHeader,
    Pagination,
    StatusBadge,
    Surface,
} from '../ui'
import { Download } from 'lucide-react'
import { downloadAuthorizedCsv } from '../../services/csvExport'
import { paginateRows } from '../ui/dataTableState'
import { useActiveStudent } from '../../context/ActiveStudentContext'
import {
    canUseStudentLeaveApi,
    createStudentLeaveApi,
    decideStudentLeaveApi,
    listStudentLeaveApi,
} from '../../services/studentLeaveApi'
import { listStudentsApi } from '../../services/studentsApi'

const LEAVE_TYPES = ['Sick Leave', 'Casual Leave', 'Emergency Leave', 'Personal Leave', 'Medical Leave']

export default function StudentLeaveWorkspace({
    mode = 'list',
    canApply = false,
    canReview = false,
    staffApplicant = false,
    title = 'Student leave requests',
    description = 'Student leave applications, review and status from the campus server.',
}) {
    const apiMode = canUseStudentLeaveApi()
    const { activeStudentId, isParentPortal } = useActiveStudent()
    const [rows, setRows] = useState([])
    const [students, setStudents] = useState([])
    const [loading, setLoading] = useState(apiMode)
    const [error, setError] = useState('')
    const [query, setQuery] = useState('')
    const [status, setStatus] = useState('')
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)
    const [form, setForm] = useState({
        studentId: '',
        leaveType: 'Sick Leave',
        fromDate: '',
        toDate: '',
        reason: '',
    })
    const [reviewNote, setReviewNote] = useState({})

    const reload = () => {
        if (!apiMode) {
            setRows([])
            setLoading(false)
            setError('Student leave requires a signed-in API session.')
            return Promise.resolve()
        }
        setLoading(true)
        return listStudentLeaveApi()
            .then((items) => {
                setRows(Array.isArray(items) ? items : [])
                setError('')
            })
            .catch((err) => {
                setRows([])
                setError(err?.message || 'Could not load student leave requests.')
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        reload()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [apiMode])

    useEffect(() => {
        if (!staffApplicant || !apiMode) return undefined
        let cancelled = false
        listStudentsApi()
            .then((items) => {
                if (!cancelled) setStudents(Array.isArray(items) ? items : [])
            })
            .catch(() => {
                if (!cancelled) setStudents([])
            })
        return () => {
            cancelled = true
        }
    }, [staffApplicant, apiMode])

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase()
        return rows.filter((row) => {
            if (status && row.status !== status) return false
            if (!q) return true
            return [row.id, row.studentName, row.admissionNumber, row.leaveType, row.reason, row.status]
                .some((value) => String(value || '').toLowerCase().includes(q))
        })
    }, [rows, query, status])
    const pagination = paginateRows(filtered, { page, pageSize })

    const submit = async (event) => {
        event.preventDefault()
        try {
            const payload = {
                leaveType: form.leaveType,
                fromDate: form.fromDate,
                toDate: form.toDate,
                reason: form.reason,
            }
            if (staffApplicant) payload.studentId = form.studentId
            else if (isParentPortal && activeStudentId) payload.studentId = activeStudentId
            await createStudentLeaveApi(payload)
            toast.success('Student leave request submitted.')
            setForm({ studentId: '', leaveType: 'Sick Leave', fromDate: '', toDate: '', reason: '' })
            await reload()
        } catch (err) {
            toast.error(err?.message || 'Could not submit student leave.')
        }
    }

    const decide = async (row, nextStatus) => {
        try {
            await decideStudentLeaveApi(row.id, {
                status: nextStatus,
                reviewNote: reviewNote[row.id] || '',
            })
            toast.success(`Leave ${nextStatus.toLowerCase()}.`)
            await reload()
        } catch (err) {
            toast.error(err?.message || 'Could not update this leave request.')
        }
    }

    const columns = [
        { key: 'id', label: 'Request ID', required: true, render: (row) => <span className='font-semibold text-[var(--erp-ink)]'>{row.id}</span> },
        { key: 'studentName', label: 'Student' },
        { key: 'className', label: 'Class', render: (row) => [row.className, row.section].filter(Boolean).join(' - ') || '—' },
        { key: 'leaveType', label: 'Leave type' },
        { key: 'period', label: 'Period', render: (row) => `${row.fromDate} – ${row.toDate}` },
        { key: 'reason', label: 'Reason' },
        { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    ]

    return (
        <section className='space-y-5'>
            <PageHeader title={mode === 'apply' ? 'Add student leave request' : title} description={description} context={`${rows.length} total · ${filtered.length} matching`} />
            <IntegrationNotice
                state={apiMode ? 'connected' : 'demo'}
                title={apiMode ? 'Student leave is loaded from the server' : 'Student leave API is unavailable'}
                description='Applications and decisions are stored on the campus server. Staff leave remains on the existing leave-request screens.'
            />
            {canApply ? (
                <Surface title='Apply for leave' description='The request stays Pending until an authorized reviewer decides.'>
                    <form className='grid grid-cols-1 gap-4 md:grid-cols-2' onSubmit={submit}>
                        {staffApplicant ? (
                            <label className='text-sm font-medium text-[var(--erp-ink)]'>
                                Student
                                <select
                                    required
                                    className='mt-1 w-full rounded-md border border-[var(--erp-line-strong)] px-3 py-2'
                                    value={form.studentId}
                                    onChange={(event) => setForm((current) => ({ ...current, studentId: event.target.value }))}
                                >
                                    <option value=''>Select student</option>
                                    {students.map((student) => (
                                        <option key={student.id} value={student.id}>
                                            {student.name || student.fullName || student.admissionNumber} {student.className ? `· ${student.className}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        ) : null}
                        <label className='text-sm font-medium text-[var(--erp-ink)]'>
                            Leave type
                            <select
                                className='mt-1 w-full rounded-md border border-[var(--erp-line-strong)] px-3 py-2'
                                value={form.leaveType}
                                onChange={(event) => setForm((current) => ({ ...current, leaveType: event.target.value }))}
                            >
                                {LEAVE_TYPES.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                        </label>
                        <label className='text-sm font-medium text-[var(--erp-ink)]'>
                            From date
                            <input required type='date' className='mt-1 w-full rounded-md border border-[var(--erp-line-strong)] px-3 py-2' value={form.fromDate} onChange={(event) => setForm((current) => ({ ...current, fromDate: event.target.value }))} />
                        </label>
                        <label className='text-sm font-medium text-[var(--erp-ink)]'>
                            To date
                            <input required type='date' className='mt-1 w-full rounded-md border border-[var(--erp-line-strong)] px-3 py-2' value={form.toDate} onChange={(event) => setForm((current) => ({ ...current, toDate: event.target.value }))} />
                        </label>
                        <label className='md:col-span-2 text-sm font-medium text-[var(--erp-ink)]'>
                            Reason
                            <textarea required minLength={3} className='mt-1 w-full rounded-md border border-[var(--erp-line-strong)] px-3 py-2' rows={3} value={form.reason} onChange={(event) => setForm((current) => ({ ...current, reason: event.target.value }))} />
                        </label>
                        <div>
                            <button type='submit' className='inline-flex min-h-10 items-center rounded-lg bg-[var(--erp-indigo)] px-4 text-sm font-semibold text-white'>Submit leave request</button>
                        </div>
                    </form>
                </Surface>
            ) : null}
            {error ? <p className='text-sm text-[var(--erp-red)]' role='alert'>{error}</p> : null}
            {loading ? (
                <p className='text-sm text-[var(--erp-muted)]'>Loading student leave requests…</p>
            ) : (
                <>
                    <DataToolbar
                        query={query}
                        onQueryChange={(value) => { setQuery(value); setPage(1) }}
                        searchPlaceholder='Search student, type or status'
                        resultCount={filtered.length}
                        onReset={() => { setQuery(''); setStatus(''); setPage(1) }}
                        actions={<button type='button' onClick={() => downloadAuthorizedCsv('student-leave.csv', filtered, ['id', 'studentName', 'className', 'leaveType', 'fromDate', 'toDate', 'status'])} className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] px-4 text-sm font-semibold text-[var(--erp-ink)]'><Download aria-hidden='true' size={16} /> Export</button>}
                        filters={(
                            <select
                                aria-label='Filter by status'
                                className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] px-3 text-sm'
                                value={status}
                                onChange={(event) => { setStatus(event.target.value); setPage(1) }}
                            >
                                <option value=''>All statuses</option>
                                <option value='Pending'>Pending</option>
                                <option value='Approved'>Approved</option>
                                <option value='Rejected'>Rejected</option>
                            </select>
                        )}
                    />
                    <DataTable
                        caption='Student leave requests'
                        rows={pagination.rows}
                        columns={columns}
                        rowKey='id'
                        emptyTitle='No student leave requests'
                        emptyDescription='Submitted applications will appear here after they are saved on the server.'
                        renderActions={canReview ? (row) => (
                            row.status === 'Pending' ? (
                                <div className='flex flex-col gap-2'>
                                    <input
                                        className='rounded-md border border-[var(--erp-line-strong)] px-2 py-1 text-xs'
                                        placeholder='Review note (required to reject)'
                                        value={reviewNote[row.id] || ''}
                                        onChange={(event) => setReviewNote((current) => ({ ...current, [row.id]: event.target.value }))}
                                    />
                                    <div className='flex gap-2'>
                                        <button type='button' className='rounded-md border px-2 py-1 text-xs font-semibold' onClick={() => decide(row, 'Approved')}>Approve</button>
                                        <button type='button' className='rounded-md border px-2 py-1 text-xs font-semibold' onClick={() => decide(row, 'Rejected')}>Reject</button>
                                    </div>
                                </div>
                            ) : <span className='text-xs text-[var(--erp-muted)]'>{row.reviewNote || 'Decided'}</span>
                        ) : undefined}
                    />
                    <Pagination {...pagination} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1) }} pageSizeOptions={[5, 10, 25]} />
                </>
            )}
        </section>
    )
}
