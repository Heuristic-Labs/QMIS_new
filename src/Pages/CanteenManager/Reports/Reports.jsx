import { useEffect, useMemo, useState } from 'react'
import { Download, IndianRupee, Layers, Package, ShoppingCart, Trash2, TrendingUp, Truck } from 'lucide-react'
import { DataTable, DataToolbar, IntegrationNotice, StatusBadge } from '../../../Common/ui'
import { filterCanteenReportRows } from '../../../Common/operations/canteenReportState'
import { canUseOpsApi, listOpsCollectionApi } from '../../../services/opsApi'
import { downloadAuthorizedCsv, downloadAuthorizedExcel } from '../../../services/csvExport'
import {
    SUMMARY_CARDS,
    REPORT_CATEGORIES,
} from './reportsData'

const CARD_ICONS = {
    'Total Sales Today': IndianRupee,
    'Total Sales This Month': TrendingUp,
    'Inventory Consumption Cost': Package,
    'Wastage Cost': Trash2,
    'Pending Vendor Bills': Truck,
    'Top Selling Menu Item': ShoppingCart,
    'Report Categories': Layers,
}

const REPORT_DEFINITIONS = {
    'Sales Report': {
        rows: [],
        rowKey: 'orderId',
        dateKey: 'orderDate',
        searchPlaceholder: 'Search order, customer or payment method…',
        columns: [
            { key: 'orderId', label: 'Order', required: true },
            { key: 'customerName', label: 'Customer', required: true },
            { key: 'customerType', label: 'Type' },
            { key: 'orderDate', label: 'Date', required: true },
            { key: 'amount', label: 'Amount', required: true },
            { key: 'paymentMethod', label: 'Payment method' },
            { key: 'status', label: 'Fulfilment', required: true, render: (row) => <StatusBadge status={row.status} /> },
        ],
    },
    'Inventory Consumption Report': {
        rows: [],
        rowKey: (row) => `${row.itemName}-${row.consumptionDate}`,
        dateKey: 'consumptionDate',
        searchPlaceholder: 'Search item, quantity or unit…',
        columns: [
            { key: 'itemName', label: 'Item', required: true },
            { key: 'openingStock', label: 'Opening', required: true },
            { key: 'consumedQuantity', label: 'Consumed', required: true },
            { key: 'remainingStock', label: 'Remaining', required: true },
            { key: 'unit', label: 'Unit' },
            { key: 'consumptionDate', label: 'Date', required: true },
        ],
    },
    'Wastage Report': {
        rows: [],
        rowKey: (row) => `${row.itemName}-${row.date}`,
        dateKey: 'date',
        searchPlaceholder: 'Search item, reason or recorder…',
        columns: [
            { key: 'itemName', label: 'Item', required: true },
            { key: 'wastedQuantity', label: 'Wasted', required: true },
            { key: 'unit', label: 'Unit' },
            { key: 'reason', label: 'Reason', required: true },
            { key: 'recordedBy', label: 'Recorded by' },
            { key: 'date', label: 'Date', required: true },
        ],
    },
    'Vendor Purchase Report': {
        rows: [],
        rowKey: 'purchaseId',
        dateKey: 'purchaseDate',
        searchPlaceholder: 'Search purchase, vendor or invoice…',
        columns: [
            { key: 'purchaseId', label: 'Purchase', required: true },
            { key: 'vendor', label: 'Vendor', required: true },
            { key: 'itemCount', label: 'Items' },
            { key: 'purchaseAmount', label: 'Amount', required: true },
            { key: 'invoiceNo', label: 'Invoice', required: true },
            { key: 'purchaseDate', label: 'Date', required: true },
        ],
    },
    'Order Summary Report': null,
}

const dateInputClass = 'min-h-10 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm text-[var(--erp-ink)]'

const Reports = () => {
    const [activeCategory, setActiveCategory] = useState(REPORT_CATEGORIES[0])
    const [query, setQuery] = useState('')
    const [fromDate, setFromDate] = useState('')
    const [toDate, setToDate] = useState('')
    const [liveRows, setLiveRows] = useState({ sales: [], inventory: [], wastage: [], vendor: [] })
    useEffect(() => {
        if (!canUseOpsApi()) return undefined
        let cancelled = false
        Promise.all([
            listOpsCollectionApi('canteen-orders').catch(() => []),
            listOpsCollectionApi('canteen-inventory').catch(() => []),
            listOpsCollectionApi('canteen-requests').catch(() => []),
        ]).then(([orders, inventory, requests]) => {
            if (cancelled) return
            setLiveRows({
                sales: (Array.isArray(orders) ? orders : []).map((row) => ({
                    orderId: row.id || row.orderId,
                    customerName: row.customerName || row.studentName || row.orderedBy || '—',
                    customerType: row.customerType || row.role || '—',
                    orderDate: row.orderDate || row.date || row.createdAt || '',
                    amount: row.amount || row.total || '',
                    paymentMethod: row.paymentMethod || row.payment || '—',
                    status: row.status || '—',
                })),
                inventory: (Array.isArray(inventory) ? inventory : []).map((row) => ({
                    itemName: row.itemName || row.name || row.item,
                    openingStock: row.openingStock || row.quantity || '',
                    consumedQuantity: row.consumedQuantity || '',
                    remainingStock: row.remainingStock || row.quantity || row.stock || '',
                    unit: row.unit || '',
                    consumptionDate: row.consumptionDate || row.updatedAt || '',
                })),
                wastage: (Array.isArray(inventory) ? inventory : []).filter((row) => row.wastedQuantity || row.wastage).map((row) => ({
                    itemName: row.itemName || row.name,
                    wastedQuantity: row.wastedQuantity || row.wastage,
                    unit: row.unit || '',
                    reason: row.reason || '',
                    recordedBy: row.recordedBy || '',
                    date: row.date || '',
                })),
                vendor: (Array.isArray(requests) ? requests : []).map((row) => ({
                    purchaseId: row.requestId || row.id,
                    vendor: row.vendor || '—',
                    itemCount: row.itemCount || '',
                    purchaseAmount: row.requestedAmount || row.amount || '',
                    invoiceNo: row.invoiceNo || '—',
                    purchaseDate: row.submittedDate || row.date || '',
                })),
            })
        })
        return () => { cancelled = true }
    }, [])
    const report = REPORT_DEFINITIONS[activeCategory]
        ? {
            ...REPORT_DEFINITIONS[activeCategory],
            rows: activeCategory === 'Sales Report' ? liveRows.sales
                : activeCategory === 'Inventory Consumption Report' ? liveRows.inventory
                    : activeCategory === 'Wastage Report' ? liveRows.wastage
                        : activeCategory === 'Vendor Purchase Report' ? liveRows.vendor
                            : [],
        }
        : null
    const visibleRows = useMemo(() => report ? filterCanteenReportRows(report.rows, {
        query,
        dateKey: report.dateKey,
        fromDate,
        toDate,
    }) : [], [fromDate, query, report, toDate])
    const resetFilters = () => {
        setQuery('')
        setFromDate('')
        setToDate('')
    }
    const selectCategory = (category) => {
        setActiveCategory(category)
        resetFilters()
    }
    const exportColumns = report ? report.columns.map((column) => ({ key: column.key, label: column.label })) : []
    const exportSlug = String(activeCategory || 'canteen-report').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const canExport = Boolean(canUseOpsApi() && report && visibleRows.length > 0)
    const exportCsv = () => {
        if (!canExport) return
        downloadAuthorizedCsv(`${exportSlug}.csv`, visibleRows, exportColumns)
    }
    const exportExcel = async () => {
        if (!canExport) return
        await downloadAuthorizedExcel(`${exportSlug}.xlsx`, visibleRows, exportColumns)
    }

    return (
        <section className='space-y-5'>
            <div className='rounded-2xl bg-white p-4 shadow-md sm:p-5'>
                <h2 className='text-xl font-semibold text-[var(--erp-ink)]'>Canteen reports</h2>
                <p className='mt-1 max-w-3xl text-sm text-[var(--erp-slate)]'>Review sales, stock consumption, wastage and vendor purchasing without presenting reference records as authoritative finance data.</p>
                <IntegrationNotice
                    state={canUseOpsApi() ? 'connected' : 'demo'}
                    className='mt-4'
                    title={canUseOpsApi() ? 'Canteen reports loaded from campus records' : 'Canteen reports unavailable offline'}
                    description='Rows come from canteen orders, inventory and request collections. Empty tables mean no matching campus records were returned.'
                />
            </div>

            <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                {SUMMARY_CARDS.map((card) => {
                    const Icon = CARD_ICONS[card.label] ?? Layers
                    return (
                        <article key={card.label} className='rounded-2xl bg-white p-4 shadow-md'>
                            <div className='flex items-start justify-between gap-3'>
                                <div><p className='text-sm text-[var(--erp-muted)]'>{card.label}</p><p className='mt-1 text-xl font-semibold text-[var(--erp-ink)]'>{card.value}</p><p className='mt-1 text-xs text-[var(--erp-slate)]'>{card.sub}</p></div>
                                <span className='rounded-xl bg-[var(--erp-indigo-soft)] p-2.5 text-[var(--erp-indigo)]'><Icon aria-hidden='true' size={20} /></span>
                            </div>
                        </article>
                    )
                })}
            </div>

            <div className='rounded-2xl bg-white p-4 shadow-md'>
                <h3 className='text-sm font-semibold text-[var(--erp-ink)]'>Report dataset</h3>
                <div className='mt-3 flex flex-wrap gap-2' role='tablist' aria-label='Canteen report datasets'>
                    {REPORT_CATEGORIES.map((category) => (
                        <button
                            key={category}
                            type='button'
                            role='tab'
                            aria-selected={activeCategory === category}
                            onClick={() => selectCategory(category)}
                            className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${activeCategory === category ? 'border-[var(--erp-indigo)] bg-[var(--erp-indigo)] text-white' : 'border-[var(--erp-line-strong)] text-[var(--erp-slate)] hover:border-[var(--erp-indigo)] hover:text-[var(--erp-indigo)]'}`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            {report ? (
                <div className='overflow-hidden rounded-2xl bg-white shadow-md'>
                    <DataToolbar
                        query={query}
                        onQueryChange={setQuery}
                        searchLabel={`Search ${activeCategory.toLowerCase()}`}
                        searchPlaceholder={report.searchPlaceholder}
                        resultCount={visibleRows.length}
                        onReset={query || fromDate || toDate ? resetFilters : undefined}
                        filters={(
                            <>
                                <label className='grid gap-1 text-sm font-medium text-[var(--erp-ink)]'>From date<input type='date' value={fromDate} onChange={(event) => setFromDate(event.target.value)} className={dateInputClass} /></label>
                                <label className='grid gap-1 text-sm font-medium text-[var(--erp-ink)]'>To date<input type='date' value={toDate} onChange={(event) => setToDate(event.target.value)} className={dateInputClass} /></label>
                            </>
                        )}
                        actions={(
                            <>
                                <button
                                    type='button'
                                    onClick={exportCsv}
                                    disabled={!canExport}
                                    title={canExport ? 'Download the filtered campus rows as CSV.' : 'Export needs loaded canteen records and campus API access.'}
                                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${canExport ? 'border-[var(--erp-line-strong)] text-[var(--erp-ink)]' : 'cursor-not-allowed border-[var(--erp-line-strong)] text-[var(--erp-muted)] opacity-70'}`}
                                >
                                    <Download aria-hidden='true' size={16} /> CSV
                                </button>
                                <button
                                    type='button'
                                    onClick={exportExcel}
                                    disabled={!canExport}
                                    title={canExport ? 'Download the filtered campus rows as Excel.' : 'Export needs loaded canteen records and campus API access.'}
                                    className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${canExport ? 'border-[var(--erp-line-strong)] text-[var(--erp-ink)]' : 'cursor-not-allowed border-[var(--erp-line-strong)] text-[var(--erp-muted)] opacity-70'}`}
                                >
                                    <Download aria-hidden='true' size={16} /> Excel
                                </button>
                            </>
                        )}
                    />
                    <DataTable
                        caption={activeCategory}
                        rows={visibleRows}
                        columns={report.columns}
                        rowKey={report.rowKey}
                        emptyTitle='No report rows match'
                        emptyDescription='No canteen records match the current filters, or the campus collection is empty.'
                    />
                </div>
            ) : (
                <IntegrationNotice
                    state='disconnected'
                    title='Order summary dataset unavailable'
                    description='The current frontend contains no independent order-summary dataset or aggregation contract. Define dimensions, measures, grouping periods, cancellation treatment and reconciliation rules before implementing this report.'
                />
            )}
        </section>
    )
}

export default Reports
