import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
    AlertTriangle,
    ClipboardCheck,
    Plus,
} from 'lucide-react'
import {
    IntegrationNotice,
    EnterpriseKpiCard,
    EnterpriseTrendChart,
    EnterpriseBreakdownCard,
    HierarchyFilterBar,
} from '../../../Common/ui'
import { isApiAuthEnabled } from '../../../services/apiClient'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import {
    getInventoryItems,
    hydrateInventoryItemsFromApi,
    INVENTORY_ITEMS_STORAGE_KEY,
} from '../Inventory/inventoryData'
import {
    getRequests,
    hydrateRequestsFromApi,
    REQUESTS_STORAGE_KEY,
} from '../RequestsApprovals/requestsData'
import StoreRequestModal from '../RequestsApprovals/Components/StoreRequestModal'

const parseMoney = (value) => {
    const n = Number(String(value ?? '').replace(/[^\d.-]/g, ''))
    return Number.isFinite(n) ? n : 0
}

const formatInr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`

const Dashboard = () => {
    const invLive = usesCampusApiForKey(INVENTORY_ITEMS_STORAGE_KEY)
    const reqLive = usesCampusApiForKey(REQUESTS_STORAGE_KEY)
    const opsLive = invLive || reqLive
    const apiMode = opsLive || isApiAuthEnabled()
    const [requestModalOpen, setRequestModalOpen] = useState(false)
    const [filterState, setFilterState] = useState({
        campus: 'All Campuses',
        department: 'Stationery Store',
        team: 'All Items',
        period: 'Today',
    })
    const [hydrating, setHydrating] = useState(opsLive)
    const [refreshKey, setRefreshKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        Promise.all([
            hydrateInventoryItemsFromApi(),
            hydrateRequestsFromApi(),
        ]).finally(() => {
            if (cancelled) return
            setHydrating(false)
            setRefreshKey((k) => k + 1)
        })
        return () => { cancelled = true }
    }, [])

    void filterState

    const inventory = useMemo(() => {
        void refreshKey
        return getInventoryItems()
    }, [refreshKey])

    const requests = useMemo(() => {
        void refreshKey
        return getRequests()
    }, [refreshKey])

    const totalSkus = inventory.length
    const inventoryValue = inventory.reduce((sum, item) => {
        const explicit = parseMoney(item.stockValue)
        if (explicit) return sum + explicit
        return sum + parseMoney(item.unitCost) * Number(item.availableQuantity || 0)
    }, 0)
    const lowStock = inventory.filter((item) => {
        const status = String(item.status || '').toLowerCase()
        return status.includes('low') || status.includes('out') || Number(item.availableQuantity) <= Number(item.reorderLevel || 0)
    })
    const pending = requests.filter((row) => String(row.status || '') === 'Pending')

    const noticeState = !opsLive && apiMode
        ? 'failed'
        : hydrating
            ? 'syncing'
            : opsLive
                ? 'connected'
                : 'failed'

    return (
        <section className='space-y-6 pb-6 font-inter'>
            {apiMode && (
                <IntegrationNotice
                    state={noticeState}
                    title={opsLive
                        ? (hydrating ? 'Loading stationery collections' : 'Connected to stationery inventory')
                        : 'Stationery API unavailable'}
                    description={opsLive
                        ? 'SKU counts and valuation recompute from hydrated inventory and requisitions. Empty collections show zeros — demo SKUs and ₹ figures are not invented.'
                        : 'Sign in with ops API access to load live stock. Demonstration inventory ledgers are not shown under API-only mode.'}
                />
            )}

            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Stores & Inventory Management
                        </h1>
                        <span className='rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100'>
                            Central Warehouse
                        </span>
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Inventory valuation, batch control, goods receipt notes (GRN), department stock outward, and automated purchase requests.
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={() => setRequestModalOpen(true)}
                        className='inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors cursor-pointer'
                    >
                        <Plus size={15} />
                        New Store Request
                    </button>
                    <NavLink
                        to='/stationery-store-manager/stock-operations'
                        className='inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs'
                    >
                        Stock Operations
                    </NavLink>
                </div>
            </div>

            <HierarchyFilterBar
                onFilterChange={setFilterState}
                showCampus={true}
                showDepartment={false}
                showTeam={false}
            />

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title='Total Catalog Items (SKUs)'
                    value={String(totalSkus)}
                    change={hydrating ? '…' : 'Live'}
                    isPositive={true}
                    context='Hydrated stationery inventory rows'
                />
                <EnterpriseKpiCard
                    title='Total Inventory Stock Value'
                    value={formatInr(inventoryValue)}
                    change='Stock value'
                    isPositive={true}
                    context='Sum of unit cost × available quantity'
                />
                <EnterpriseKpiCard
                    title='Low Stock & Out-of-Stock Items'
                    value={String(lowStock.length)}
                    change={lowStock.length ? 'Needs reorder' : 'Healthy'}
                    isPositive={lowStock.length === 0}
                    context='At or below reorder level'
                />
                <EnterpriseKpiCard
                    title='Pending Store Requisitions'
                    value={String(pending.length)}
                    change='Queue'
                    isPositive={pending.length === 0}
                    context='Awaiting authorization & dispatch'
                />
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2'>
                    <EnterpriseTrendChart
                        tabs={['Monthly Stock Inflow', 'Department Consumption', 'Inventory Value Trend']}
                        categories={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
                        dataByTab={{
                            'Monthly Stock Inflow': {
                                current: [0, 0, 0, 0, 0, 0, 0],
                                previous: [0, 0, 0, 0, 0, 0, 0],
                            },
                            'Department Consumption': {
                                current: [0, 0, 0, 0, 0, 0, 0],
                                previous: [0, 0, 0, 0, 0, 0, 0],
                            },
                            'Inventory Value Trend': {
                                current: [0, 0, 0, 0, 0, 0, inventoryValue / 1000],
                                previous: [0, 0, 0, 0, 0, 0, 0],
                            },
                        }}
                        height={280}
                    />
                </div>

                <div className='lg:col-span-1'>
                    <EnterpriseBreakdownCard
                        title='Consumption by Department'
                        items={[{ label: 'No issue ledger yet', level: 1, value: '0%' }]}
                    />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <AlertTriangle size={16} className='text-amber-500' />
                            <h3 className='text-sm font-semibold text-slate-900'>Critical Low Stock Items</h3>
                        </div>
                        <NavLink to='/stationery-store-manager/inventory' className='text-xs font-semibold text-blue-600 hover:underline'>
                            Open Inventory
                        </NavLink>
                    </div>

                    <div className='space-y-3'>
                        {lowStock.length === 0 ? (
                            <p className='text-xs text-slate-500 py-4 text-center'>No low-stock items in the live inventory.</p>
                        ) : (
                            lowStock.slice(0, 8).map((item) => (
                                <div key={item.itemId || item.itemCode} className='flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs'>
                                    <div>
                                        <p className='font-semibold text-slate-800'>{item.itemName}</p>
                                        <p className='text-slate-400 mt-0.5'>Reorder threshold: {item.reorderLevel}</p>
                                    </div>
                                    <div className='text-right'>
                                        <span className='rounded bg-amber-100 px-2 py-0.5 font-bold text-amber-800'>
                                            {item.availableQuantity} available
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <ClipboardCheck size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Pending Requisitions Queue</h3>
                        </div>
                        <NavLink to='/stationery-store-manager/requests-approvals' className='text-xs font-semibold text-blue-600 hover:underline'>
                            All Requests
                        </NavLink>
                    </div>

                    <div className='space-y-3'>
                        {pending.length === 0 ? (
                            <p className='text-xs text-slate-500 py-4 text-center'>No pending requisitions.</p>
                        ) : (
                            pending.slice(0, 8).map((req) => (
                                <div key={req.requestId} className='flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs'>
                                    <div>
                                        <p className='font-semibold text-slate-800'>{req.requestType || req.type || req.title}</p>
                                        <p className='text-slate-400 mt-0.5'>{req.requestId}</p>
                                    </div>
                                    <span className='rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-700'>
                                        {req.status}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <StoreRequestModal
                open={requestModalOpen}
                onClose={() => setRequestModalOpen(false)}
                onSubmitSuccess={(newReq) => {
                    setRefreshKey((k) => k + 1)
                    alert(`Store Request ${newReq.requestId} submitted successfully.`)
                }}
            />
        </section>
    )
}

export default Dashboard
