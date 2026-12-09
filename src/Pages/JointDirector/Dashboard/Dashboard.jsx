import React, { useEffect, useMemo, useState } from 'react'
import {
    EnterpriseKpiCard,
    EnterpriseTrendChart,
    EnterpriseBreakdownCard,
    EnterpriseBarChart,
    EnterpriseDonutChart,
    HierarchyFilterBar,
    IntegrationNotice,
} from '../../../Common/ui'
import { ClipboardCheck, ShieldAlert } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { isApiAuthEnabled } from '../../../services/apiClient'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import { REQUESTS_STORAGE_KEY } from '../RequestApprovals/requestApprovalData'
import { emptyJdDashboardView, loadLiveJdDashboard } from './liveDashboardLoader'
import { ROLES } from '../../../constants/roles'

const kpiByLabel = (cards, label) => cards.find((c) => c.label === label)?.value ?? '0'

const Dashboard = () => {
    const opsLive = usesCampusApiForKey(REQUESTS_STORAGE_KEY)
    const apiMode = opsLive || isApiAuthEnabled()
    const [filterState, setFilterState] = useState({
        campus: 'All Campuses',
        department: 'Operations & Logistics',
        team: 'All Teams / Wings',
        period: 'Today',
    })
    const [snap, setSnap] = useState(() => emptyJdDashboardView())
    const [hydrating, setHydrating] = useState(true)
    const [loadFailed, setLoadFailed] = useState(false)

    useEffect(() => {
        let cancelled = false
        setHydrating(true)
        setLoadFailed(false)
        loadLiveJdDashboard(ROLES.JOINT_DIRECTOR)
            .then((data) => {
                if (cancelled) return
                setSnap(data || emptyJdDashboardView())
            })
            .catch(() => {
                if (cancelled) return
                setSnap(emptyJdDashboardView())
                setLoadFailed(true)
            })
            .finally(() => {
                if (!cancelled) setHydrating(false)
            })
        return () => { cancelled = true }
    }, [])

    void filterState

    const cards = snap.kpiCards || []
    const staff = kpiByLabel(cards, 'Total Employees')
    const pending = kpiByLabel(cards, 'Pending Approvals')
    const escalations = kpiByLabel(cards, 'Open Escalations')
    const criticalIt = kpiByLabel(cards, 'Critical IT Issues')
    const transportSummary = (snap.departmentSummaries || []).find((d) => d.department === 'Transport')
    const activeVehicles = transportSummary?.metrics?.find((m) => m.label === 'Active Vehicles')?.value ?? '0'
    const maintenanceDue = transportSummary?.metrics?.find((m) => m.label === 'Maintenance Due')?.value ?? '0'

    const workloadItems = useMemo(() => {
        const rows = snap.departmentWorkload || []
        if (!rows.length) return []
        const max = Math.max(1, ...rows.map((r) => r.pendingTasks + r.openTickets + r.lowStock))
        return rows.map((row) => {
            const total = row.pendingTasks + row.openTickets + row.lowStock
            const pct = Math.round((total / max) * 100)
            const level = pct >= 75 ? 3 : pct >= 40 ? 2 : 1
            return { label: row.department, level, value: `${pct}%` }
        })
    }, [snap.departmentWorkload])

    const openWorkOrders = useMemo(() => {
        const rows = snap.departmentWorkload || []
        const order = ['Transport', 'Campus Maintenance', 'Stationery Store', 'IT Support', 'CCTV/Sec', 'Housekeeping']
        const aliases = {
            Transport: 'Transport',
            'Stationery Store': 'Stationery Store',
            'IT Support': 'IT Support',
            Housekeeping: 'Housekeeping',
            Canteen: 'Canteen',
        }
        return order.map((label) => {
            const key = Object.keys(aliases).find((k) => aliases[k] === label) || label
            const row = rows.find((r) => r.department === key)
            return row ? row.pendingTasks + row.openTickets + row.lowStock : 0
        })
    }, [snap.departmentWorkload])

    const approvalsTrend = snap.operationsTrend?.approvals || [0, 0, 0, 0, 0, 0, 0]
    const escalationsTrend = snap.operationsTrend?.escalations || [0, 0, 0, 0, 0, 0, 0]
    const tasksTrend = snap.operationsTrend?.tasks || [0, 0, 0, 0, 0, 0, 0]
    const labels = snap.operationsTrend?.labels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

    const noticeState = !opsLive && apiMode
        ? 'failed'
        : hydrating
            ? 'syncing'
            : loadFailed
                ? 'failed'
                : opsLive
                    ? 'connected'
                    : 'failed'

    return (
        <div className='space-y-6 pb-6 font-inter'>
            {apiMode && (
                <IntegrationNotice
                    state={noticeState}
                    title={opsLive
                        ? (hydrating ? 'Loading operations collections' : 'Connected to operations collections')
                        : 'Operations API unavailable'}
                    description={opsLive
                        ? 'KPIs recompute from hydrated approvals, escalations, tickets, fleet, and inventory. Empty collections show zeros — demo figures are not invented.'
                        : 'Sign in with ops API access to load live operations KPIs. Hardcoded demo staffing and pending lists are not shown.'}
                />
            )}

            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Operations Command Center
                        </h1>
                        <span className='rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100'>
                            Joint Director Workspace
                        </span>
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Live operational intelligence across Transport, Stationery Stores, IT Helpdesk, Campus Maintenance, CCTV, and Physical File Room.
                    </p>
                </div>
            </div>

            <HierarchyFilterBar
                onFilterChange={setFilterState}
                showCampus={true}
                showDepartment={true}
                showTeam={false}
            />

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title='Total Operations Staff'
                    value={staff}
                    change={hydrating ? '…' : 'Live'}
                    isPositive={true}
                    context='From employee directory when available'
                />
                <EnterpriseKpiCard
                    title='Vehicle Fleet Readiness'
                    value={`${activeVehicles} active`}
                    change={maintenanceDue === '0' ? 'No due' : `${maintenanceDue} due`}
                    isPositive={maintenanceDue === '0'}
                    context='Hydrated transport fleet records'
                />
                <EnterpriseKpiCard
                    title='Pending Approvals'
                    value={pending}
                    change='Inbox'
                    isPositive={Number(pending) === 0}
                    context='Awaiting Joint Director sign-off'
                />
                <EnterpriseKpiCard
                    title='Active Escalations & Tickets'
                    value={String(Number(escalations) + Number(criticalIt))}
                    change={`${criticalIt} critical IT`}
                    isPositive={Number(criticalIt) === 0}
                    context='Open escalations plus critical IT tickets'
                />
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2'>
                    <EnterpriseTrendChart
                        tabs={['Operations Workload', 'Ticket Resolution Rate', 'Fleet Fuel Trends']}
                        categories={labels}
                        dataByTab={{
                            'Operations Workload': {
                                current: tasksTrend,
                                previous: approvalsTrend,
                            },
                            'Ticket Resolution Rate': {
                                current: escalationsTrend,
                                previous: Array(labels.length).fill(0),
                            },
                            'Fleet Fuel Trends': {
                                current: Array(labels.length).fill(0),
                                previous: Array(labels.length).fill(0),
                            },
                        }}
                        height={280}
                    />
                </div>

                <div className='lg:col-span-1'>
                    <EnterpriseBreakdownCard
                        title='Department Workload Level'
                        items={workloadItems.length
                            ? workloadItems
                            : [
                                { label: 'No live workload', level: 1, value: '0%' },
                            ]}
                    />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <EnterpriseBarChart
                    title='Open Work Orders by Sub-Department'
                    categories={['Transport', 'Maintenance', 'Store', 'IT Support', 'CCTV/Sec', 'Housekeeping']}
                    data={openWorkOrders}
                    barColor='#BAE6FD'
                    height={230}
                    unit=''
                />

                <EnterpriseDonutChart
                    title='Operations Expenditure Distribution'
                    data={(snap.approvalsByDepartment || [])
                        .filter((d) => d.amount > 0)
                        .map((d, index) => ({
                            name: d.department,
                            value: d.amount,
                            color: ['#1E40AF', '#3B82F6', '#93C5FD', '#64748B', '#0EA5E9'][index % 5],
                        }))}
                    height={230}
                />
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <ClipboardCheck size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Pending Purchase & Replenishment Requisitions</h3>
                        </div>
                        <NavLink to='/joint-director/request-approvals' className='text-xs font-semibold text-blue-600 hover:underline'>
                            View All
                        </NavLink>
                    </div>

                    <div className='space-y-3'>
                        {(snap.pendingApprovals || []).length === 0 ? (
                            <p className='text-xs text-slate-500 py-4 text-center'>No pending approvals in the live inbox.</p>
                        ) : (
                            snap.pendingApprovals.map((item) => (
                                <div key={item.requestId} className='flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs'>
                                    <div>
                                        <p className='font-semibold text-slate-800'>{item.department} · {item.type}</p>
                                        <p className='text-slate-400 mt-0.5'>{item.requestId}</p>
                                    </div>
                                    <div className='text-right'>
                                        <p className='font-bold text-slate-900'>{item.amount}</p>
                                        <span className='text-[10px] text-amber-600 font-semibold'>Awaiting Sign-off</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <ShieldAlert size={16} className='text-red-500' />
                            <h3 className='text-sm font-semibold text-slate-900'>Critical Operational Alerts</h3>
                        </div>
                        <span className='rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-600'>
                            Immediate Action
                        </span>
                    </div>

                    <div className='space-y-3'>
                        {(snap.criticalAlerts || []).length === 0 ? (
                            <p className='text-xs text-slate-500 py-4 text-center'>No critical alerts from live inventory or tickets.</p>
                        ) : (
                            snap.criticalAlerts.map((alert) => (
                                <div key={`${alert.department}-${alert.alert}`} className='rounded-xl border border-red-100 bg-red-50/30 p-3 text-xs'>
                                    <div className='flex items-center justify-between'>
                                        <span className='font-semibold text-slate-800'>{alert.department}</span>
                                    </div>
                                    <p className='mt-1 text-slate-600'>{alert.alert}</p>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
