import React, { useEffect, useMemo, useState } from 'react'
import { Bus, Droplet, FileText, RefreshCw, Route, Users, Wrench } from 'lucide-react'
import { IntegrationNotice } from '../../../Common/ui'
import { canUseOpsApi } from '../../../services/opsApi'
import { getRoutes, hydrateRoutesFromApi } from '../../TransportManager/RouteManagement/routeManagementData'
import { getVehicles, hydrateVehiclesFromApi } from '../../TransportManager/VehicleManagement/vehicleManagementData'
import { getDrivers, hydrateDriversFromApi } from '../../TransportManager/DriverManagement/driverManagementData'
import { getFuelExpenses, hydrateTransportExpensesFromApi } from '../../TransportManager/TransportExpenses/transportExpensesData'
import { getMaintenanceRecords, hydrateMaintenanceRecordsFromApi } from '../../TransportManager/VehicleMaintenance/vehicleMaintenanceData'
import {
    OVERVIEW_SECTIONS,
    docStatusBadgeColor,
    driverStatusBadgeColor,
    getDriverDisplayName,
    getFleetSummary as getDemoFleetSummary,
    getSectionSummary as getDemoSectionSummary,
    getSectionTable as getDemoSectionTable,
    maintenanceStatusBadgeColor,
} from './transportOverviewData'

const SECTION_ICONS = {
    routes: Route,
    vehicles: Bus,
    drivers: Users,
    'fuel-expenses': Droplet,
    'vehicle-maintenance': Wrench,
    'vehicle-documents': FileText,
}

const parseAmount = (value = '') => Number(String(value).replace(/[^\d.]/g, '')) || 0
const formatRupee = (amount) => `₹${Math.round(amount).toLocaleString('en-IN')}`

const docStatusFromDate = (dateStr) => {
    if (!dateStr) return 'Valid'
    const d = new Date(dateStr)
    if (Number.isNaN(d.getTime())) return 'Valid'
    const diffDays = Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    if (diffDays < 0) return 'Expired'
    if (diffDays <= 45) return 'Expiring Soon'
    return 'Valid'
}

const deriveVehicleDocuments = (vehicles = []) => {
    const docs = []
    vehicles.forEach((v) => {
        const number = v.vehicleNumber || v.id || '—'
        const type = v.vehicleType || '—'
        if (v.insuranceExpiryDate) {
            docs.push({
                id: `${number}-ins`,
                vehicleNumber: number,
                vehicleType: type,
                docType: 'Insurance Certificate',
                issuedOn: v.insuranceIssuedOn || '—',
                validTill: v.insuranceExpiryDate,
                status: docStatusFromDate(v.insuranceExpiryDate),
            })
        }
        if (v.pollutionExpiryDate) {
            docs.push({
                id: `${number}-pol`,
                vehicleNumber: number,
                vehicleType: type,
                docType: 'Pollution Certificate',
                issuedOn: v.pollutionIssuedOn || '—',
                validTill: v.pollutionExpiryDate,
                status: docStatusFromDate(v.pollutionExpiryDate),
            })
        }
        if (v.fitnessExpiryDate) {
            docs.push({
                id: `${number}-fit`,
                vehicleNumber: number,
                vehicleType: type,
                docType: 'Fitness Certificate',
                issuedOn: v.fitnessIssuedOn || '—',
                validTill: v.fitnessExpiryDate,
                status: docStatusFromDate(v.fitnessExpiryDate),
            })
        }
    })
    return docs
}

const SummaryCard = ({ label, value, description }) => (
    <div className='bg-white rounded-2xl shadow-md p-5'>
        <p className='text-sm font-medium text-[#808080]'>{label}</p>
        <p className='text-3xl font-bold text-[#0C1E5B] mt-2'>{value}</p>
        {description && <p className='text-sm text-[#667085] mt-2'>{description}</p>}
    </div>
)

const MiniStat = ({ label, value }) => (
    <div className='rounded-xl border border-[#E4E7EC] bg-[#FAFBFC] p-4'>
        <p className='text-xs font-medium text-[#808080]'>{label}</p>
        <p className='text-xl font-semibold text-[#515DEF] mt-1'>{value}</p>
    </div>
)

const TransportOverview = () => {
    const apiMode = canUseOpsApi()
    const [activeSection, setActiveSection] = useState('routes')
    const [reloadKey, setReloadKey] = useState(0)
    const [liveState, setLiveState] = useState({
        key: -1,
        status: 'idle',
        routes: [],
        vehicles: [],
        drivers: [],
        fuelExpenses: [],
        maintenanceRecords: [],
        error: '',
    })

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        Promise.allSettled([
            hydrateRoutesFromApi(),
            hydrateVehiclesFromApi(),
            hydrateDriversFromApi(),
            hydrateTransportExpensesFromApi(),
            hydrateMaintenanceRecordsFromApi(),
        ])
            .then((results) => {
                if (cancelled) return
                const allFailed = results.every((r) => r.status === 'rejected')
                if (allFailed) {
                    setLiveState({
                        key: reloadKey,
                        status: 'error',
                        routes: [],
                        vehicles: [],
                        drivers: [],
                        fuelExpenses: [],
                        maintenanceRecords: [],
                        error: 'Could not load transport records from server.',
                    })
                    return
                }
                setLiveState({
                    key: reloadKey,
                    status: 'ready',
                    routes: getRoutes(),
                    vehicles: getVehicles(),
                    drivers: getDrivers(),
                    fuelExpenses: getFuelExpenses(),
                    maintenanceRecords: getMaintenanceRecords(),
                    error: '',
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const current = liveState.key === reloadKey
    const status = !apiMode ? 'failed' : current ? liveState.status : 'loading'
    const vehicleDocuments = useMemo(
        () => (apiMode ? deriveVehicleDocuments(liveState.vehicles) : []),
        [apiMode, liveState.vehicles],
    )

    const fleetSummary = useMemo(() => {
        if (!apiMode) return getDemoFleetSummary()
        const { routes, vehicles, drivers, fuelExpenses, maintenanceRecords } = liveState
        const totalStops = routes.reduce((sum, r) => sum + (Number(r.totalStops ?? r.stops?.length) || 0), 0)
        const totalCapacity = vehicles.reduce((sum, v) => sum + (Number(v.capacity) || 0), 0)
        const activeDrivers = drivers.filter((d) => d.status === 'Active').length
        const fuelSpend = fuelExpenses.reduce((sum, item) => sum + parseAmount(item.amount), 0)
        const scheduledMaintenance = maintenanceRecords.filter((m) => m.status === 'Scheduled').length
        const expiringDocs = vehicleDocuments.filter((doc) => doc.status === 'Expiring Soon').length
        return {
            totalRoutes: routes.length,
            totalVehicles: vehicles.length,
            activeDrivers,
            totalDrivers: drivers.length,
            totalStops,
            totalCapacity,
            fuelSpend: formatRupee(fuelSpend),
            scheduledMaintenance,
            expiringDocs,
            totalDocuments: vehicleDocuments.length,
        }
    }, [apiMode, liveState, vehicleDocuments])

    const sectionSummary = useMemo(() => {
        if (!apiMode) return getDemoSectionSummary(activeSection)
        const { routes, vehicles, drivers, fuelExpenses, maintenanceRecords } = liveState
        switch (activeSection) {
            case 'routes': {
                const avgDist = routes.length
                    ? (routes.reduce((s, r) => s + (parseFloat(r.distance) || 0), 0) / routes.length).toFixed(1)
                    : '0.0'
                return [
                    { label: 'Active Routes', value: routes.length },
                    { label: 'Total Stops', value: routes.reduce((s, r) => s + (Number(r.totalStops ?? r.stops?.length) || 0), 0) },
                    { label: 'Avg Distance', value: `${avgDist} km` },
                    { label: 'Assigned Vehicles', value: new Set(routes.map((r) => r.vehicleNumber).filter(Boolean)).size },
                ]
            }
            case 'vehicles':
                return [
                    { label: 'Fleet Size', value: vehicles.length },
                    { label: 'Total Capacity', value: vehicles.reduce((s, v) => s + (Number(v.capacity) || 0), 0) },
                    { label: 'Van / Bus Types', value: new Set(vehicles.map((v) => v.vehicleType).filter(Boolean)).size },
                    { label: 'With Insurance Expiry', value: vehicles.filter((v) => Boolean(v.insuranceExpiryDate)).length },
                ]
            case 'drivers':
                return [
                    { label: 'Total Drivers', value: drivers.length },
                    { label: 'Active', value: drivers.filter((d) => d.status === 'Active').length },
                    { label: 'On Leave', value: drivers.filter((d) => d.status === 'On Leave').length },
                    { label: 'Assigned to Routes', value: drivers.filter((d) => Boolean(d.routeAssigned)).length },
                ]
            case 'fuel-expenses': {
                const total = fuelExpenses.reduce((s, item) => s + parseAmount(item.amount), 0)
                const totalLitres = fuelExpenses.reduce((s, item) => s + (parseFloat(item.fuelQuantity) || 0), 0)
                return [
                    { label: 'Fuel Entries', value: fuelExpenses.length },
                    { label: 'Total Spend', value: formatRupee(total) },
                    { label: 'Total Quantity', value: `${totalLitres} L` },
                    { label: 'Vehicles Fueled', value: new Set(fuelExpenses.map((f) => f.vehicleNumber).filter(Boolean)).size },
                ]
            }
            case 'vehicle-maintenance':
                return [
                    { label: 'Records', value: maintenanceRecords.length },
                    { label: 'Scheduled', value: maintenanceRecords.filter((m) => m.status === 'Scheduled').length },
                    { label: 'Pending', value: maintenanceRecords.filter((m) => m.status === 'Pending').length },
                    { label: 'Est. Cost', value: formatRupee(maintenanceRecords.reduce((s, m) => s + parseAmount(m.estimatedCost), 0)) },
                ]
            case 'vehicle-documents':
                return [
                    { label: 'Documents Tracked', value: vehicleDocuments.length },
                    { label: 'Valid', value: vehicleDocuments.filter((d) => d.status === 'Valid').length },
                    { label: 'Expiring Soon', value: vehicleDocuments.filter((d) => d.status === 'Expiring Soon').length },
                    { label: 'Expired', value: vehicleDocuments.filter((d) => d.status === 'Expired').length },
                ]
            default:
                return []
        }
    }, [apiMode, activeSection, liveState, vehicleDocuments])

    const { columns, rows } = useMemo(() => {
        if (!apiMode) return getDemoSectionTable(activeSection)
        const { routes, vehicles, drivers, fuelExpenses, maintenanceRecords } = liveState
        switch (activeSection) {
            case 'routes':
                return {
                    columns: [
                        { key: 'id', label: 'Route ID' },
                        { key: 'routeName', label: 'Route Name' },
                        { key: 'vehicleNumber', label: 'Vehicle' },
                        { key: 'driverName', label: 'Driver' },
                        { key: 'totalStops', label: 'Stops' },
                        { key: 'distance', label: 'Distance' },
                        { key: 'pickUpTime', label: 'Pickup' },
                    ],
                    rows: routes,
                }
            case 'vehicles':
                return {
                    columns: [
                        { key: 'vehicleNumber', label: 'Vehicle No.' },
                        { key: 'vehicleType', label: 'Type' },
                        { key: 'capacity', label: 'Capacity' },
                        { key: 'driverName', label: 'Driver' },
                        { key: 'lastServiceDate', label: 'Last Service' },
                        { key: 'nextServiceDate', label: 'Next Service' },
                        { key: 'insuranceExpiryDate', label: 'Insurance Expiry' },
                    ],
                    rows: vehicles,
                }
            case 'drivers':
                return {
                    columns: [
                        { key: 'id', label: 'Driver ID' },
                        { key: 'name', label: 'Name' },
                        { key: 'mobileNumber', label: 'Mobile' },
                        { key: 'licenseNumber', label: 'License No.' },
                        { key: 'licenseExpiry', label: 'License Expiry' },
                        { key: 'routeAssigned', label: 'Route' },
                        { key: 'status', label: 'Status', badge: true, badgeMap: driverStatusBadgeColor },
                    ],
                    rows: drivers.map((driver) => ({ ...driver, name: getDriverDisplayName(driver) })),
                }
            case 'fuel-expenses':
                return {
                    columns: [
                        { key: 'expenseId', label: 'Expense ID' },
                        { key: 'vehicleNumber', label: 'Vehicle' },
                        { key: 'driverName', label: 'Driver' },
                        { key: 'fuelDate', label: 'Date' },
                        { key: 'fuelStation', label: 'Station' },
                        { key: 'fuelQuantity', label: 'Quantity' },
                        { key: 'amount', label: 'Amount' },
                        { key: 'paymentMode', label: 'Payment' },
                    ],
                    rows: fuelExpenses,
                }
            case 'vehicle-maintenance':
                return {
                    columns: [
                        { key: 'serviceId', label: 'Service ID' },
                        { key: 'vehicleNumber', label: 'Vehicle' },
                        { key: 'serviceType', label: 'Service Type' },
                        { key: 'lastServiceDate', label: 'Last Service' },
                        { key: 'nextServiceDate', label: 'Next Service' },
                        { key: 'estimatedCost', label: 'Est. Cost' },
                        { key: 'status', label: 'Status', badge: true, badgeMap: maintenanceStatusBadgeColor },
                    ],
                    rows: maintenanceRecords,
                }
            case 'vehicle-documents':
                return {
                    columns: [
                        { key: 'vehicleNumber', label: 'Vehicle No.' },
                        { key: 'vehicleType', label: 'Type' },
                        { key: 'docType', label: 'Document' },
                        { key: 'issuedOn', label: 'Issued On' },
                        { key: 'validTill', label: 'Valid Till' },
                        { key: 'status', label: 'Status', badge: true, badgeMap: docStatusBadgeColor },
                    ],
                    rows: vehicleDocuments,
                }
            default:
                return { columns: [], rows: [] }
        }
    }, [apiMode, activeSection, liveState, vehicleDocuments])

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                <div>
                    <h1 className='text-2xl font-semibold text-black'>Transport Overview</h1>
                    <p className='text-sm text-[#667085] mt-1'>
                        School-wide transport governance view — routes, fleet, drivers, fuel, maintenance, and compliance documents.
                    </p>
                </div>
                {apiMode && (
                    <button
                        type='button'
                        onClick={() => setReloadKey((k) => k + 1)}
                        disabled={status === 'loading'}
                        className='inline-flex items-center gap-2 self-start rounded-lg border border-[#D9D9D9] px-4 py-2 text-sm font-medium text-[#1E1E1E] hover:bg-[#F2F4F7] cursor-pointer disabled:opacity-60'
                    >
                        <RefreshCw size={15} className={status === 'loading' ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                )}
            </div>

            <IntegrationNotice
                state={apiMode ? 'live' : 'failed'}
                title={apiMode ? 'Live Campus Transport Records (PostgreSQL)' : 'Browser sample transport overview'}
                description={apiMode
                    ? 'Hydrated read-only from Transport Manager collections in PostgreSQL; vehicle documents derive from live fleet expiry fields.'
                    : 'Sample transport records when signed out.'}
            />

            {status === 'error' && (
                <div role='alert' className='rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center justify-between gap-4'>
                    <span className='text-sm text-red-800'>{liveState.error}</span>
                    <button type='button' onClick={() => setReloadKey((k) => k + 1)} className='rounded-lg bg-[#515DEF] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer'>
                        Retry
                    </button>
                </div>
            )}

            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'>
                <SummaryCard
                    label='Active Routes'
                    value={status === 'loading' ? '…' : fleetSummary.totalRoutes}
                    description={`${fleetSummary.totalStops} stops across campus routes`}
                />
                <SummaryCard
                    label='Fleet Vehicles'
                    value={status === 'loading' ? '…' : fleetSummary.totalVehicles}
                    description={`${fleetSummary.totalCapacity} total passenger capacity`}
                />
                <SummaryCard
                    label='Active Drivers'
                    value={status === 'loading' ? '…' : `${fleetSummary.activeDrivers} / ${fleetSummary.totalDrivers}`}
                    description='Drivers currently active'
                />
                <SummaryCard
                    label='Recent Fuel Spend'
                    value={status === 'loading' ? '…' : fleetSummary.fuelSpend}
                    description={`${fleetSummary.scheduledMaintenance} services scheduled · ${fleetSummary.expiringDocs} docs expiring soon`}
                />
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex flex-wrap gap-2'>
                    {OVERVIEW_SECTIONS.map((section) => {
                        const Icon = SECTION_ICONS[section.key]
                        const isActive = activeSection === section.key
                        return (
                            <button
                                key={section.key}
                                type='button'
                                onClick={() => setActiveSection(section.key)}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                                    isActive
                                        ? 'bg-[#515DEF] text-white'
                                        : 'bg-[#EDEEF5] text-[#515DEF] hover:bg-[#515DEF33]'
                                }`}
                            >
                                {Icon && <Icon size={16} />}
                                {section.label}
                            </button>
                        )
                    })}
                </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                {sectionSummary.map((item) => (
                    <MiniStat key={item.label} label={item.label} value={status === 'loading' ? '…' : item.value} />
                ))}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex items-center gap-2 mb-4'>
                    {SECTION_ICONS[activeSection] && (
                        <span className='flex size-9 items-center justify-center rounded-lg bg-[#515DEF33] text-[#515DEF]'>
                            {React.createElement(SECTION_ICONS[activeSection], { size: 18 })}
                        </span>
                    )}
                    <h2 className='text-xl font-medium text-black'>
                        {OVERVIEW_SECTIONS.find((s) => s.key === activeSection)?.label}
                    </h2>
                </div>

                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr>
                                {columns.map((column, index) => (
                                    <th
                                        key={column.key}
                                        className={`px-2 py-3.5 text-[#0C1E5B] font-medium uppercase ${
                                            index === 0 ? 'rounded-s-lg' : index === columns.length - 1 ? 'rounded-e-lg' : ''
                                        }`}
                                    >
                                        {column.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {status === 'loading' ? (
                                <tr>
                                    <td colSpan={Math.max(1, columns.length)} className='px-2 py-8 text-center text-[#667085]'>
                                        Loading transport records…
                                    </td>
                                </tr>
                            ) : rows.length === 0 ? (
                                <tr>
                                    <td colSpan={Math.max(1, columns.length)} className='px-2 py-8 text-center text-[#667085]'>
                                        No records found in PostgreSQL for this transport section.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row, rowIndex) => (
                                    <tr key={row.id ?? `${row.vehicleNumber ?? rowIndex}-${row.docType ?? row.expenseId ?? row.serviceId ?? ''}`} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                        {columns.map((column, index) => {
                                            const value = row[column.key] ?? '—'
                                            const badgeClass = column.badgeMap?.[value] ?? docStatusBadgeColor[value]
                                            return (
                                                <td key={column.key} className={`px-2 py-4 ${index === 0 ? 'rounded-s-lg' : ''}`}>
                                                    {column.badge ? (
                                                        <span className={`inline-flex px-2 py-1 rounded-lg text-xs font-semibold ${badgeClass ?? 'bg-[#66708533] text-[#667085]'}`}>
                                                            {value}
                                                        </span>
                                                    ) : (
                                                        value
                                                    )}
                                                </td>
                                            )
                                        })}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                <p className='text-sm font-medium text-[#515DEF] mt-4'>
                    Showing {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
                </p>
            </div>
        </section>
    )
}

export default TransportOverview
