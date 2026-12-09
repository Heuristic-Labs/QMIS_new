import { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Bus, ClipboardCheck, MapPinned, Wrench } from 'lucide-react'
import { IntegrationNotice, PageHeader, StatusBadge } from '../../../Common/ui'
import { isApiAuthEnabled } from '../../../services/apiClient'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import {
    getVehicles,
    hydrateVehiclesFromApi,
    VEHICLES_STORAGE_KEY,
} from '../VehicleManagement/vehicleManagementData'
import {
    getRoutes,
    hydrateRoutesFromApi,
    ROUTES_STORAGE_KEY,
} from '../RouteManagement/routeManagementData'
import {
    getMaintenanceRecords,
    hydrateMaintenanceRecordsFromApi,
    MAINTENANCE_RECORDS_STORAGE_KEY,
} from '../VehicleMaintenance/vehicleMaintenanceData'
import {
    getMaintenanceRequests,
    getFuelRequests,
    hydrateTransportApprovalRequestsFromApi,
    TRANSPORT_APPROVAL_REQUESTS_STORAGE_KEY,
} from '../RequestApprovals/requestApprovalsData'

const QUICK_LINKS = [
    { label: 'Review fleet', to: '/transport-manager/vehicle-management' },
    { label: 'Manage routes', to: '/transport-manager/route-management' },
    { label: 'Assign duties', to: '/transport-manager/assign-duty' },
    { label: 'Review maintenance', to: '/transport-manager/vehicle-maintenance' },
]

const isPendingApproval = (row) => {
    const status = String(row?.status || row?.workflowStatus || '').toLowerCase()
    return status.includes('pending') || status.includes('awaiting') || status.includes('in review') || status.includes('in-process')
}

const isMaintenanceDue = (row) => {
    const status = String(row?.status || '').toLowerCase()
    return status.includes('due') || status.includes('pending') || status.includes('scheduled')
}

const Dashboard = () => {
    const fleetLive = usesCampusApiForKey(VEHICLES_STORAGE_KEY)
        || usesCampusApiForKey(ROUTES_STORAGE_KEY)
        || usesCampusApiForKey(MAINTENANCE_RECORDS_STORAGE_KEY)
        || usesCampusApiForKey(TRANSPORT_APPROVAL_REQUESTS_STORAGE_KEY)
    const apiMode = fleetLive || isApiAuthEnabled()
    const [hydrating, setHydrating] = useState(fleetLive)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        Promise.all([
            hydrateVehiclesFromApi(),
            hydrateRoutesFromApi(),
            hydrateMaintenanceRecordsFromApi(),
            hydrateTransportApprovalRequestsFromApi(),
        ]).finally(() => {
            if (cancelled) return
            setHydrating(false)
            setRefreshKey((k) => k + 1)
        })
        return () => { cancelled = true }
    }, [])

    const vehicles = useMemo(() => { void refreshKey; return getVehicles() }, [refreshKey])
    const routes = useMemo(() => { void refreshKey; return getRoutes() }, [refreshKey])
    const maintenance = useMemo(() => { void refreshKey; return getMaintenanceRecords() }, [refreshKey])
    const approvalQueue = useMemo(() => {
        void refreshKey
        return [...getMaintenanceRequests(), ...getFuelRequests()].filter(isPendingApproval)
    }, [refreshKey])

    const maintenanceDue = maintenance.filter(isMaintenanceDue)
    const metrics = [
        { label: 'Fleet records', value: vehicles.length, detail: fleetLive ? 'Hydrated vehicles' : 'No live fleet', icon: Bus },
        { label: 'Active routes', value: routes.length, detail: fleetLive ? 'Hydrated route plans' : 'No live routes', icon: MapPinned },
        { label: 'Maintenance due', value: maintenanceDue.length, detail: 'Needs scheduling review', icon: Wrench },
        { label: 'Approval queue', value: approvalQueue.length, detail: 'Requests awaiting decision', icon: ClipboardCheck },
    ]

    const attention = [
        ...maintenanceDue.slice(0, 3).map((row) => ({
            id: row.id || row.maintenanceId || 'MT',
            title: row.issue || row.serviceType || 'Maintenance review',
            context: `${row.vehicleNumber || row.vehicleId || 'Vehicle'} · ${row.nextServiceDate || row.dueDate || row.status || ''}`.trim(),
            status: row.status || 'Pending',
            to: '/transport-manager/vehicle-maintenance',
        })),
        ...approvalQueue.slice(0, 3).map((row) => ({
            id: row.id || row.requestId || 'REQ',
            title: row.purpose || row.title || row.requestType || 'Approval request',
            context: row.vehicleNumber || row.requestedBy || row.status || '',
            status: row.status || 'Pending',
            to: '/transport-manager/request-approvals',
        })),
    ].slice(0, 5)

    const noticeState = !fleetLive && apiMode
        ? 'failed'
        : hydrating
            ? 'syncing'
            : fleetLive
                ? 'connected'
                : 'failed'

    return (
        <section>
            <PageHeader
                title='Transport operations briefing'
                description='Fleet readiness, route coverage, maintenance risk and approval work requiring transport management attention.'
                context={fleetLive ? 'Live transport collections' : 'Transport services not connected'}
            />

            {apiMode && (
                <IntegrationNotice
                    state={noticeState}
                    title={fleetLive
                        ? (hydrating ? 'Loading transport collections' : 'Connected to transport collections')
                        : 'Transport API unavailable'}
                    description={fleetLive
                        ? 'Counts recompute from hydrated vehicles, routes, maintenance, and approval queues. Empty collections show zeros.'
                        : 'Sign in with ops API access to load live fleet telemetry. Reference demo counts (12/8/3/4) are not shown.'}
                    className='mb-5'
                />
            )}

            <dl className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                {metrics.map(({ label, value, detail, icon: Icon }) => (
                    <div key={label} className='rounded-2xl border border-[var(--erp-line)] bg-white p-4 shadow-[var(--erp-shadow-subtle)]'>
                        <div className='flex items-start justify-between gap-3'>
                            <div>
                                <dt className='text-sm font-medium text-[var(--erp-muted)]'>{label}</dt>
                                <dd className='mt-1 text-2xl font-semibold text-[var(--erp-ink)]'>{value}</dd>
                            </div>
                            <span className='grid size-10 place-items-center rounded-xl bg-[var(--erp-primary-soft)] text-[var(--erp-primary)]'>
                                {Icon && <Icon size={19} aria-hidden='true' />}
                            </span>
                        </div>
                        <p className='mt-2 text-xs text-[var(--erp-slate)]'>{detail}</p>
                    </div>
                ))}
            </dl>

            <div className='mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.6fr)]'>
                <section className='rounded-2xl border border-[var(--erp-line)] bg-white p-4 shadow-[var(--erp-shadow-subtle)]' aria-labelledby='transport-attention-heading'>
                    <div className='flex items-center gap-2'>
                        <AlertTriangle className='text-amber-600' size={19} aria-hidden='true' />
                        <h3 id='transport-attention-heading' className='text-lg font-semibold text-[var(--erp-ink)]'>Attention queue</h3>
                    </div>
                    <div className='mt-4 divide-y divide-[var(--erp-line)]'>
                        {attention.length === 0 ? (
                            <p className='py-6 text-sm text-[var(--erp-muted)] text-center'>No attention items from live transport data.</p>
                        ) : (
                            attention.map((item) => (
                                <article key={item.id} className='flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between'>
                                    <div className='min-w-0'>
                                        <p className='font-semibold text-[var(--erp-ink)]'>{item.title}</p>
                                        <p className='mt-1 text-sm text-[var(--erp-slate)]'>{item.id} · {item.context}</p>
                                    </div>
                                    <div className='flex items-center gap-2'>
                                        <StatusBadge status={item.status} />
                                        <NavLink to={item.to} className='inline-flex min-h-9 items-center gap-1 rounded-lg border border-[var(--erp-primary)] px-3 py-1.5 text-sm font-semibold text-[var(--erp-primary)]'>
                                            Review <ArrowRight size={14} aria-hidden='true' />
                                        </NavLink>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                </section>

                <section className='rounded-2xl border border-[var(--erp-line)] bg-white p-4 shadow-[var(--erp-shadow-subtle)]' aria-labelledby='transport-quick-links-heading'>
                    <h3 id='transport-quick-links-heading' className='text-lg font-semibold text-[var(--erp-ink)]'>Common actions</h3>
                    <div className='mt-4 grid gap-2'>
                        {QUICK_LINKS.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                className='flex min-h-11 items-center justify-between rounded-xl border border-[var(--erp-line)] px-3 py-2 text-sm font-semibold text-[var(--erp-slate)] hover:border-[var(--erp-primary)] hover:text-[var(--erp-primary)]'
                            >
                                {item.label}
                                <ArrowRight size={15} aria-hidden='true' />
                            </NavLink>
                        ))}
                    </div>
                </section>
            </div>
        </section>
    )
}

export default Dashboard
