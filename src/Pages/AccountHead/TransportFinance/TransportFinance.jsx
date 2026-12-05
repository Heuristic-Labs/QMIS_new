import { useEffect, useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'react-toastify'
import { PageHeader } from '../../../Common/ui'
import { canUseOpsApi, listOpsCollectionApi } from '../../../services/opsApi'
import { useFinance } from '../financeDomain/FinanceContext'
import AddVehicleModal from './Components/AddVehicleModal'
import LogDamageModal from './Components/LogDamageModal'
import FleetServiceTab from './Components/FleetServiceTab'
import MaintenanceDamageTab from './Components/MaintenanceDamageTab'
import ComplianceTab from './Components/ComplianceTab'
import FuelExpenseClaimsTab from './Components/FuelExpenseClaimsTab'
import StaffSalariesTab from './Components/StaffSalariesTab'
import {
    TRANSPORT_ACADEMIC_YEARS,
    TRANSPORT_TABS,
} from './transportFinanceData'

const initialsFor = (name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
    if (!parts.length) return null
    return parts.map((part) => part[0]).join('').slice(0, 2).toUpperCase()
}

const mapOpsVehicle = (row) => {
    const driver = row.driverName || row.driver || '—'
    const category = row.category || (String(row.vehicleType || '').toLowerCase().includes('van') ? 'Van' : 'Bus')
    return {
        id: row.id || row.vehicleNumber || `V-${Date.now()}`,
        regNo: row.vehicleNumber || row.regNo || '—',
        type: category === 'Car' ? 'Van' : (category || 'Bus'),
        route: row.routeName || row.route || 'Unassigned',
        driver,
        driverInitials: initialsFor(driver === '—' ? '' : driver),
        lastService: row.lastServiceDate || row.lastService || 'Not recorded',
        nextServiceDue: row.nextServiceDate || row.nextServiceDue || 'Not scheduled',
        odometer: row.currentOdometer ? `${Number(row.currentOdometer).toLocaleString('en-IN')} km` : (row.odometer || '—'),
        status: row.status || (row.nextServiceDate ? 'Active' : 'Idle'),
        capacity: row.capacity,
        source: 'ops',
    }
}

const TransportFinance = () => {
    const {
        transportFleet = [],
        setTransportFleet,
        transportMaintenance = [],
        setTransportMaintenance,
        financePersistence,
    } = useFinance()
    const apiLive = Boolean(financePersistence?.apiEnabled)
    const [activeTab, setActiveTab] = useState('fleet-service')
    const [academicYear, setAcademicYear] = useState(TRANSPORT_ACADEMIC_YEARS[0])
    const [addVehicleModal, setAddVehicleModal] = useState(false)
    const [logDamageModal, setLogDamageModal] = useState(false)
    const [opsVehicles, setOpsVehicles] = useState([])
    const [opsError, setOpsError] = useState('')
    const [loadingOps, setLoadingOps] = useState(false)

    useEffect(() => {
        if (!canUseOpsApi()) return undefined
        let cancelled = false
        setLoadingOps(true)
        listOpsCollectionApi('transport-vehicles')
            .then((rows) => {
                if (cancelled) return
                setOpsVehicles(Array.isArray(rows) ? rows.map(mapOpsVehicle) : [])
                setOpsError('')
            })
            .catch((err) => {
                if (cancelled) return
                setOpsError(err?.message || 'Could not load transport vehicles.')
            })
            .finally(() => {
                if (!cancelled) setLoadingOps(false)
            })
        return () => { cancelled = true }
    }, [])

    const fleetVehicles = useMemo(() => {
        const financeRows = (transportFleet || []).map((row) => ({ ...row, source: row.source || 'finance' }))
        const byReg = new Map()
        ;[...opsVehicles, ...financeRows].forEach((row) => {
            const key = String(row.regNo || row.id).toUpperCase()
            if (!byReg.has(key)) byReg.set(key, row)
        })
        return Array.from(byReg.values())
    }, [opsVehicles, transportFleet])

    const addFinanceVehicle = (vehicle) => {
        const record = {
            id: `V-${Date.now()}`,
            ...vehicle,
            lastService: 'Not recorded',
            nextServiceDue: 'Not scheduled',
            odometer: '0 km',
            status: 'Idle',
            source: 'finance',
        }
        setTransportFleet((current) => [record, ...(current || [])])
        toast.success(apiLive ? 'Vehicle saved to the Finance transport fleet.' : 'Vehicle added locally.')
    }

    const addMaintenanceRecord = (record) => {
        const next = {
            id: `MR-${Date.now()}`,
            ...record,
            status: 'Pending Approval',
        }
        setTransportMaintenance((current) => [next, ...(current || [])])
        toast.success(apiLive ? 'Maintenance record saved on the Finance server.' : 'Maintenance record added locally.')
    }

    return (
        <section className='space-y-5'>
            <PageHeader
                title='Transport finance'
                context={`Academic year ${academicYear}`}
                actions={(
                    <>
                        <label className='grid gap-1 text-xs font-semibold text-[var(--erp-slate)]'>Academic year
                            <select value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm'>
                                {TRANSPORT_ACADEMIC_YEARS.map((year) => <option key={year}>{year}</option>)}
                            </select>
                        </label>
                        <button type='button' disabled title='Export requires the connected transport reporting API.' className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] bg-white px-4 text-sm font-semibold text-[var(--erp-muted)] opacity-60'>
                            <Download aria-hidden='true' size={16} /> Export unavailable
                        </button>
                    </>
                )}
            />

            <div className='flex gap-2 overflow-x-auto border-b border-[var(--erp-line)]' role='tablist' aria-label='Transport finance views'>
                {TRANSPORT_TABS.map((tab) => (
                    <button key={tab.id} type='button' role='tab' aria-selected={activeTab === tab.id} onClick={() => setActiveTab(tab.id)} className={`min-h-11 whitespace-nowrap border-b-2 px-3 text-sm font-semibold ${activeTab === tab.id ? 'border-[var(--erp-indigo)] text-[var(--erp-indigo)]' : 'border-transparent text-[var(--erp-slate)]'}`}>
                        {tab.label}
                    </button>
                ))}
            </div>

            {activeTab === 'fleet-service' && (
                <FleetServiceTab
                    fleetVehicles={fleetVehicles}
                    onAddVehicle={() => setAddVehicleModal(true)}
                    liveMode
                />
            )}
            {activeTab === 'maintenance-damage' && (
                <MaintenanceDamageTab
                    maintenanceRecords={transportMaintenance}
                    onLogDamage={() => setLogDamageModal(true)}
                    liveMode
                />
            )}
            {activeTab === 'compliance' && <ComplianceTab />}
            {activeTab === 'fuel-expense-claims' && <FuelExpenseClaimsTab />}
            {activeTab === 'staff-salaries' && <StaffSalariesTab />}

            <AddVehicleModal isOpen={addVehicleModal} onClose={() => setAddVehicleModal(false)} onSave={addFinanceVehicle} liveMode={apiLive} />
            <LogDamageModal isOpen={logDamageModal} onClose={() => setLogDamageModal(false)} onSave={addMaintenanceRecord} liveMode={apiLive} />
        </section>
    )
}

export default TransportFinance
