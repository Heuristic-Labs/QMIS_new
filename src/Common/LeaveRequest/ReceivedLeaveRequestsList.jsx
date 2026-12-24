import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Download } from 'lucide-react'
import { NavLink, useSearchParams } from 'react-router-dom'
import { canUseLeaveApi } from '../../services/leaveApi'
import DataTable from '../ui/DataTable'
import DataToolbar from '../ui/DataToolbar'
import IntegrationNotice from '../ui/IntegrationNotice'
import PageHeader from '../ui/PageHeader'
import Pagination from '../ui/Pagination'
import StatusBadge from '../ui/StatusBadge'
import { paginateRows, parseTableState, serializeTableState } from '../ui/dataTableState'
import { isAwaitingApprover, LEAVE_STATUSES, parseLeaveDate } from './leaveRequestData'
import { getLeaveReceivedViewPath } from './leaveRequestConfigs'
import { useLeaveRequests } from './useLeaveRequests'
import { downloadAuthorizedCsv } from '../../services/csvExport'

export default function ReceivedLeaveRequestsList({ roleKey: roleKeyProp, description }) {
    const apiMode = canUseLeaveApi()
    const { roleKey, requests, loading } = useLeaveRequests('received', roleKeyProp)
    const [urlParams, setUrlParams] = useSearchParams()
    const initialTableState = parseTableState(urlParams)
    const [search, setSearch] = useState(initialTableState.query)
    const [statusFilter, setStatusFilter] = useState(initialTableState.filters.status || '')
    const [fromDate, setFromDate] = useState(initialTableState.filters.fromDate || '')
    const [page, setPage] = useState(initialTableState.page)
    const [pageSize, setPageSize] = useState(initialTableState.pageSize)

    const filteredRequests = useMemo(() => {
        const query = search.trim().toLowerCase()
        const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null
        return requests.filter((request) => {
            if (statusFilter && request.status !== statusFilter) return false
            const requestDate = parseLeaveDate(request.appliedDate)
            if (from && requestDate && requestDate < from) return false
            if (!query) return true
            return [request.leaveRequestId, request.requestedBy, request.role, request.leaveType, request.status]
                .some((value) => String(value || '').toLowerCase().includes(query))
        })
    }, [requests, search, statusFilter, fromDate])
    const pagination = paginateRows(filteredRequests, { page, pageSize })

    useEffect(() => {
        setUrlParams(serializeTableState({
            query: search,
            page: pagination.page,
            pageSize,
            filters: { status: statusFilter, fromDate },
        }), { replace: true })
    }, [fromDate, pageSize, pagination.page, search, setUrlParams, statusFilter])

    const resetFilters = () => {
        setSearch('')
        setStatusFilter('')
        setFromDate('')
        setPage(1)
    }
    const awaitingCount = requests.filter((request) => isAwaitingApprover(request, roleKey)).length

    const columns = [
        { key: 'leaveRequestId', label: 'Request ID', required: true, render: (request) => <span className='font-semibold text-[var(--erp-ink)]'>{request.leaveRequestId}</span> },
        { key: 'requestedBy', label: 'Requester', render: (request) => <span><span className='block font-medium text-[var(--erp-ink)]'>{request.requestedBy}</span><span className='text-xs text-[var(--erp-muted)]'>{request.role}{request.department ? ` · ${request.department}` : ''}</span></span> },
        { key: 'leaveType', label: 'Leave type' },
        { key: 'period', label: 'Period', render: (request) => <span>{request.fromDate} – {request.toDate}<span className='block text-xs text-[var(--erp-muted)]'>{request.totalDays} day{Number(request.totalDays) === 1 ? '' : 's'}</span></span> },
        { key: 'appliedDate', label: 'Applied' },
        {
            key: 'status',
            label: 'Decision state',
            render: (request) => (
                <span>
                    <StatusBadge status={request.status} />
                    {request.status === 'Pending' && request.approverRole ? (
                        <span className='mt-1 block text-xs text-[var(--erp-muted)]'>
                            Waiting: {String(request.approverRole)}
                        </span>
                    ) : null}
                </span>
            ),
        },
    ]

    return (
        <section className='space-y-5'>
            <PageHeader
                title='Leave approvals'
                description={description || 'Review requests assigned to your role and record a clear decision.'}
                context={`${awaitingCount} awaiting your decision · ${requests.length} visible`}
            />

            <IntegrationNotice
                state={apiMode ? 'connected' : 'demo'}
                title={apiMode ? 'Connected to the leave approval API' : 'Browser-stored approval queue'}
                description={apiMode
                    ? 'Requests are loaded from the server. Approve only when the row is waiting on your role; HR finalises after the department head.'
                    : 'Decisions are stored locally. Balance checks, delegation, staff notifications and an authoritative audit trail require the backend leave service.'}
            />

            {loading ? (
                <p className='text-sm text-[var(--erp-muted)]'>Loading leave approvals…</p>
            ) : (
                <div className='overflow-hidden rounded-[var(--erp-radius-surface)] border border-[var(--erp-line)] bg-white'>
                    <DataToolbar
                        query={search}
                        onQueryChange={(value) => { setSearch(value); setPage(1) }}
                        searchPlaceholder='Search request or requester'
                        resultCount={filteredRequests.length}
                        onReset={resetFilters}
                        filters={(
                            <>
                                <label className='grid gap-1 text-xs font-medium text-[var(--erp-slate)]'>Decision state
                                    <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm'>
                                        <option value=''>All statuses</option>
                                        {LEAVE_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                                    </select>
                                </label>
                                <label className='grid gap-1 text-xs font-medium text-[var(--erp-slate)]'>Applied from
                                    <input type='date' value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] px-3 text-sm' />
                                </label>
                            </>
                        )}
                        actions={<button type='button' onClick={() => downloadAuthorizedCsv('received-leave-requests.csv', filteredRequests, ['leaveRequestId', 'requestedBy', 'leaveType', 'fromDate', 'toDate', 'status'])} className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] px-4 text-sm font-semibold text-[var(--erp-ink)]'><Download aria-hidden='true' size={16} /> Export</button>}
                    />
                    <DataTable
                        caption='Leave approvals'
                        rows={pagination.rows}
                        columns={columns}
                        rowKey='id'
                        emptyTitle='No approval requests found'
                        emptyDescription='No requests match the current filters or role scope.'
                        renderActions={(request) => (
                            <NavLink
                                to={getLeaveReceivedViewPath(roleKey, request.id)}
                                className='inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--erp-line-strong)] px-3 text-xs font-semibold text-[var(--erp-ink)]'
                            >
                                {isAwaitingApprover(request, roleKey) ? 'Decide' : 'Review'}
                                {' '}
                                <ArrowUpRight aria-hidden='true' size={14} />
                            </NavLink>
                        )}
                    />
                    <Pagination {...pagination} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1) }} />
                </div>
            )}
        </section>
    )
}
