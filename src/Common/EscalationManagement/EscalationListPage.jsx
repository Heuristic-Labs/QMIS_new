import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Download, Plus, RefreshCw } from 'lucide-react'
import { NavLink, useLocation, useSearchParams } from 'react-router-dom'
import { canUseEscalationsApi } from '../../services/escalationApi'
import DataTable from '../ui/DataTable'
import DataToolbar from '../ui/DataToolbar'
import FeedbackState from '../ui/FeedbackState'
import IntegrationNotice from '../ui/IntegrationNotice'
import PageHeader from '../ui/PageHeader'
import Pagination from '../ui/Pagination'
import StatusBadge from '../ui/StatusBadge'
import { paginateRows, parseTableState, serializeTableState } from '../ui/dataTableState'
import { getWorkflowState } from '../ui/workflow'
import { getRoleConfig } from './escalationRoleConfig'
import {
    ESCALATION_STATUSES,
    ESCALATIONS_UPDATED_EVENT,
    getAllEscalations,
    getReceivedEscalations,
    getResolveByDate,
    getSentEscalations,
    hydrateEscalationsFromApi,
    parseEscalationDate,
} from './escalationData'
import { formatEscalatedToDisplay } from './escalationUsersData'
import { useEscalationContext } from './useEscalationContext'

const VIEW_ALL_FE_ROLES = new Set(['superAdmin', 'admin'])

const EscalationListPage = ({ roleKey }) => {
    const { pathname } = useLocation()
    const effectiveRoleKey = roleKey || (pathname.startsWith('/parent') ? 'parent' : (pathname.startsWith('/student') ? 'student' : null))
    const resolvedRoleKey = effectiveRoleKey || roleKey
    const roleConfig = getRoleConfig(resolvedRoleKey)
    const { currentUser } = useEscalationContext(resolvedRoleKey)
    const apiMode = canUseEscalationsApi()
    const canAdd = Boolean(roleConfig?.escalatesToRoleKey)
    const canViewAll = apiMode && VIEW_ALL_FE_ROLES.has(resolvedRoleKey)

    const [urlParams, setUrlParams] = useSearchParams()
    const initialTableState = parseTableState(urlParams)
    const [listView, setListView] = useState(
        initialTableState.filters.view || (canAdd ? 'sent' : canViewAll ? 'all' : 'received'),
    )
    const [fromDate, setFromDate] = useState(initialTableState.filters.fromDate || '')
    const [toDate, setToDate] = useState(initialTableState.filters.toDate || '')
    const [statusFilter, setStatusFilter] = useState(initialTableState.filters.status || '')
    const [search, setSearch] = useState(initialTableState.query)
    const [page, setPage] = useState(initialTableState.page)
    const [pageSize, setPageSize] = useState(initialTableState.pageSize)
    const [reloadKey, setReloadKey] = useState(0)
    const [revision, setRevision] = useState(0)
    const [hydrateStatus, setHydrateStatus] = useState({ key: -1, status: 'idle' })

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        hydrateEscalationsFromApi({ includeAll: canViewAll })
            .then((ok) => {
                if (cancelled) return
                setHydrateStatus({ key: reloadKey, status: ok ? 'ready' : 'error' })
                setRevision((r) => r + 1)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, canViewAll, reloadKey])

    useEffect(() => {
        const refresh = () => setRevision((r) => r + 1)
        window.addEventListener(ESCALATIONS_UPDATED_EVENT, refresh)
        return () => window.removeEventListener(ESCALATIONS_UPDATED_EVENT, refresh)
    }, [])

    const current = hydrateStatus.key === reloadKey
    const loading = apiMode && (!current || hydrateStatus.status === 'loading')

    const sentEscalations = useMemo(() => {
        void revision
        return getSentEscalations(resolvedRoleKey, currentUser)
    }, [resolvedRoleKey, currentUser, revision])

    const receivedEscalations = useMemo(() => {
        void revision
        return getReceivedEscalations(resolvedRoleKey, currentUser)
    }, [resolvedRoleKey, currentUser, revision])

    const allCampusEscalations = useMemo(() => {
        void revision
        return canViewAll ? getAllEscalations() : []
    }, [canViewAll, revision])

    const activeList = listView === 'all' && canViewAll
        ? allCampusEscalations
        : listView === 'received'
            ? receivedEscalations
            : sentEscalations

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase()
        const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null
        const to = toDate ? new Date(`${toDate}T23:59:59.999`) : null
        return activeList.filter((item) => {
            if (statusFilter && item.status !== statusFilter) return false
            const itemDate = parseEscalationDate(item.escalationDate)
            if (from && itemDate < from) return false
            if (to && itemDate > to) return false
            if (!query) return true
            return [item.id, item.escalationId, item.escalatedBy, item.description, item.escalatedTo, item.escalatedToUserName]
                .some((value) => String(value || '').toLowerCase().includes(query))
        })
    }, [activeList, fromDate, search, statusFilter, toDate])

    const pagination = paginateRows(filtered, { page, pageSize })

    useEffect(() => {
        setUrlParams(serializeTableState({
            query: search,
            page: pagination.page,
            pageSize,
            filters: { view: listView, status: statusFilter, fromDate, toDate },
        }), { replace: true })
    }, [fromDate, listView, pageSize, pagination.page, search, setUrlParams, statusFilter, toDate])

    if (!roleConfig) {
        return <FeedbackState kind='permission' title='Escalations unavailable' description='Escalation routing is not configured for this role.' />
    }

    const switchView = (value) => {
        setListView(value)
        setPage(1)
    }
    const resetFilters = () => {
        setSearch('')
        setStatusFilter('')
        setFromDate('')
        setToDate('')
        setPage(1)
    }

    const columns = [
        { key: 'id', label: 'Escalation ID', required: true, render: (item) => <span className='font-semibold text-[var(--erp-ink)]'>{item.escalationId || item.id}</span> },
        { key: 'escalatedBy', label: 'Raised by', render: (item) => <span><span className='block font-medium text-[var(--erp-ink)]'>{item.escalatedBy}</span><span className='text-xs text-[var(--erp-muted)]'>{item.escalatedByRole}</span></span> },
        { key: 'escalatedTo', label: 'Owner', render: formatEscalatedToDisplay },
        { key: 'description', label: 'Issue', render: (item) => <span className='line-clamp-2 max-w-sm'>{item.description}</span> },
        { key: 'escalationDate', label: 'Raised' },
        { key: 'resolveBy', label: 'SLA due', render: (item) => getResolveByDate(item).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) },
        {
            key: 'status',
            label: 'Workflow state',
            render: (item) => {
                const workflow = getWorkflowState(item.status, { dueAt: getResolveByDate(item) })
                return <StatusBadge status={workflow.key} label={workflow.overdue ? `${item.status} · overdue` : item.status} />
            },
        },
    ]

    return (
        <section className='space-y-5'>
            <PageHeader
                title={listView === 'all' ? 'Campus Escalations Monitor' : listView === 'received' ? 'Received Issues & Escalations' : 'Report Issue / Escalation'}
                description={`Routing: ${roleConfig.hierarchyLabel || 'Not configured'}`}
                context={loading ? 'Loading escalations from server…' : `${activeList.length} total · ${filtered.length} matching`}
                actions={canAdd && listView === 'sent' ? (
                    <NavLink to={`${roleConfig.routeBase}/add-escalation`} className='inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--erp-indigo)] px-4 text-sm font-semibold text-white'>
                        <Plus aria-hidden='true' size={16} /> Report Issue / Escalate
                    </NavLink>
                ) : null}
            />

            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Escalation Queue & 24-Hour SLA Clock' : 'Browser-stored escalation queue'}
                description={apiMode
                    ? 'Escalations, 24h auto-escalation sweeps, notifications, and audit trails are persisted in PostgreSQL.'
                    : 'Ownership and SLA are calculated in the UI when signed out.'}
            />

            <div className='inline-flex rounded-lg border border-[var(--erp-line-strong)] bg-white p-1' role='tablist' aria-label='Escalation queue'>
                {canAdd && <button type='button' role='tab' aria-selected={listView === 'sent'} onClick={() => switchView('sent')} className={`min-h-9 rounded-md px-3 text-sm font-semibold cursor-pointer ${listView === 'sent' ? 'bg-[var(--erp-ink)] text-white' : 'text-[var(--erp-slate)]'}`}>Sent ({sentEscalations.length})</button>}
                <button type='button' role='tab' aria-selected={listView === 'received'} onClick={() => switchView('received')} className={`min-h-9 rounded-md px-3 text-sm font-semibold cursor-pointer ${listView === 'received' ? 'bg-[var(--erp-ink)] text-white' : 'text-[var(--erp-slate)]'}`}>Received ({receivedEscalations.length})</button>
                {canViewAll && <button type='button' role='tab' aria-selected={listView === 'all'} onClick={() => switchView('all')} className={`min-h-9 rounded-md px-3 text-sm font-semibold cursor-pointer ${listView === 'all' ? 'bg-[var(--erp-ink)] text-white' : 'text-[var(--erp-slate)]'}`}>All Campus ({allCampusEscalations.length})</button>}
            </div>

            <div className='overflow-hidden rounded-[var(--erp-radius-surface)] border border-[var(--erp-line)] bg-white'>
                <DataToolbar
                    query={search}
                    onQueryChange={(value) => { setSearch(value); setPage(1) }}
                    searchPlaceholder='Search ID, owner or issue'
                    resultCount={filtered.length}
                    onReset={resetFilters}
                    filters={(
                        <>
                            <label className='grid gap-1 text-xs font-medium text-[var(--erp-slate)]'>Status
                                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm'>
                                    <option value=''>All statuses</option>
                                    {ESCALATION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                                </select>
                            </label>
                            <label className='grid gap-1 text-xs font-medium text-[var(--erp-slate)]'>From date
                                <input type='date' value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1) }} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] px-3 text-sm' />
                            </label>
                            <label className='grid gap-1 text-xs font-medium text-[var(--erp-slate)]'>To date
                                <input type='date' value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1) }} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] px-3 text-sm' />
                            </label>
                        </>
                    )}
                    actions={(
                        <div className='flex items-center gap-2'>
                            {apiMode && (
                                <button
                                    type='button'
                                    onClick={() => setReloadKey((k) => k + 1)}
                                    disabled={loading}
                                    className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] px-3 text-sm font-semibold text-[var(--erp-ink)] cursor-pointer disabled:opacity-60'
                                >
                                    <RefreshCw aria-hidden='true' size={15} className={loading ? 'animate-spin' : ''} /> Refresh
                                </button>
                            )}
                            <button type='button' disabled title='Export service is not connected' className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] px-4 text-sm font-semibold text-[var(--erp-muted)] opacity-65'>
                                <Download aria-hidden='true' size={16} /> Export unavailable
                            </button>
                        </div>
                    )}
                />
                <DataTable
                    caption={listView === 'all' ? 'All campus escalations' : listView === 'received' ? 'Received escalations' : 'Sent escalations'}
                    rows={pagination.rows}
                    columns={columns}
                    rowKey='id'
                    emptyTitle={loading ? 'Loading escalations…' : 'No escalations found'}
                    emptyDescription={loading ? 'Fetching escalations from PostgreSQL.' : 'No escalations match this queue and filter combination.'}
                    renderActions={(item) => (
                        <NavLink to={`${roleConfig.routeBase}/view/${encodeURIComponent(item.id)}`} className='inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--erp-line-strong)] px-3 text-xs font-semibold text-[var(--erp-ink)]'>
                            Review <ArrowUpRight aria-hidden='true' size={14} />
                        </NavLink>
                    )}
                />
                <Pagination {...pagination} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(1) }} />
            </div>
        </section>
    )
}

export default EscalationListPage
