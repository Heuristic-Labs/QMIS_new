import React, { useMemo } from 'react'
import ReactECharts from 'echarts-for-react'
import { RefreshCw } from 'lucide-react'
import { IntegrationNotice } from '../../../Common/ui'
import FinanceDataTable from './Components/FinanceDataTable'
import {
    COLLECTION_SPLIT,
    getOverviewSummary,
    INCOME_EXPENDITURE_TREND,
    RECENT_COLLECTIONS,
    RECENT_EXPENSES,
    transactionStatusBadgeColor,
} from './financeOverviewData'
import { useLiveSuperAdminFinance } from './useLiveSuperAdminFinance'

const FinanceOverview = () => {
    const { apiMode, status, model, error, reload } = useLiveSuperAdminFinance()

    const summary = useMemo(
        () => (apiMode ? model.overviewSummary : getOverviewSummary()),
        [apiMode, model.overviewSummary],
    )
    const trendData = apiMode ? model.trend : INCOME_EXPENDITURE_TREND
    const splitData = apiMode ? model.collectionSplit : COLLECTION_SPLIT
    const recentCollections = apiMode ? model.recentCollections : RECENT_COLLECTIONS
    const recentExpenses = apiMode ? model.recentExpenses : RECENT_EXPENSES

    const incomeExpenseOption = useMemo(() => ({
        tooltip: { trigger: 'axis' },
        legend: { data: ['Income', 'Expenditure'], bottom: 0, textStyle: { color: '#667085', fontSize: 11 } },
        grid: { left: 48, right: 24, top: 24, bottom: 48 },
        xAxis: {
            type: 'category',
            data: trendData.labels,
            axisLabel: { color: '#667085', fontSize: 11 },
        },
        yAxis: {
            type: 'value',
            axisLabel: { color: '#667085', fontSize: 11, formatter: '{value}L' },
            splitLine: { lineStyle: { color: '#F2F4F7' } },
        },
        series: [
            {
                name: 'Income',
                type: 'bar',
                data: trendData.income,
                itemStyle: { color: '#515DEF', borderRadius: [4, 4, 0, 0] },
                barWidth: 24,
            },
            {
                name: 'Expenditure',
                type: 'bar',
                data: trendData.expenditure,
                itemStyle: { color: '#FF5722', borderRadius: [4, 4, 0, 0] },
                barWidth: 24,
            },
        ],
    }), [trendData])

    const collectionSplitOption = useMemo(() => ({
        tooltip: { trigger: 'item', formatter: '{b}: {d}%' },
        series: [{
            type: 'pie',
            radius: ['42%', '68%'],
            center: ['50%', '45%'],
            label: { show: false },
            data: [
                { name: 'Online', value: splitData.onlineValue, itemStyle: { color: '#515DEF' } },
                { name: 'Offline', value: splitData.offlineValue, itemStyle: { color: '#B4C4FF' } },
            ],
        }],
    }), [splitData])

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                <div>
                    <h1 className='text-2xl font-semibold text-black'>Finance Overview</h1>
                    <p className='text-sm text-[#667085] mt-1'>
                        School-wide financial governance view — collections, fees, wallets, transport costs, accounting, and reports.
                    </p>
                </div>
                {apiMode && (
                    <button
                        type='button'
                        onClick={reload}
                        disabled={status === 'loading'}
                        className='inline-flex items-center gap-2 self-start rounded-lg border border-[#D9D9D9] px-4 py-2 text-sm font-medium text-[#1E1E1E] hover:bg-[#F2F4F7] cursor-pointer disabled:opacity-60'
                    >
                        <RefreshCw size={15} className={status === 'loading' ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                )}
            </div>

            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Finance Snapshot (PostgreSQL)' : 'Browser sample finance overview'}
                description={apiMode
                    ? 'Aggregated read-only from /api/v1/finance/state in PostgreSQL.'
                    : 'Sample financial metrics when signed out.'}
            />

            {status === 'error' && (
                <div role='alert' className='rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-center justify-between gap-4'>
                    <span className='text-sm text-red-800'>{error}</span>
                    <button type='button' onClick={reload} className='rounded-lg bg-[#515DEF] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer'>
                        Retry
                    </button>
                </div>
            )}

            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4'>
                {summary.map((item) => (
                    <div key={item.label} className='bg-white rounded-2xl shadow-md p-5'>
                        <p className='text-sm font-medium text-[#808080]'>{item.label}</p>
                        <p className='text-2xl font-bold text-[#0C1E5B] mt-2'>
                            {status === 'loading' ? '…' : item.value}
                        </p>
                        {item.sub && <p className='text-sm text-[#667085] mt-2'>{item.sub}</p>}
                    </div>
                ))}
            </div>

            <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
                <div className='bg-white rounded-2xl shadow-md p-4'>
                    <h2 className='text-lg font-semibold text-black mb-4'>Income vs Expenditure (₹ Lakhs)</h2>
                    <ReactECharts option={incomeExpenseOption} style={{ height: 280 }} />
                </div>
                <div className='bg-white rounded-2xl shadow-md p-4'>
                    <h2 className='text-lg font-semibold text-black mb-4'>Collection Split</h2>
                    <ReactECharts option={collectionSplitOption} style={{ height: 220 }} />
                    <div className='grid grid-cols-2 gap-4 mt-2'>
                        <div className='rounded-xl border border-[#E4E7EC] p-3'>
                            <p className='text-xs text-[#808080]'>Online ({splitData.onlinePercent}%)</p>
                            <p className='text-sm font-semibold text-[#515DEF] mt-1'>{splitData.onlineAmount}</p>
                        </div>
                        <div className='rounded-xl border border-[#E4E7EC] p-3'>
                            <p className='text-xs text-[#808080]'>Offline</p>
                            <p className='text-sm font-semibold text-[#515DEF] mt-1'>{splitData.offlineAmount}</p>
                        </div>
                    </div>
                </div>
            </div>

            <FinanceDataTable
                title='Recent Collections'
                columns={[
                    { key: 'id', label: 'Receipt ID' },
                    { key: 'student', label: 'Student' },
                    { key: 'category', label: 'Category' },
                    { key: 'amount', label: 'Amount' },
                    { key: 'paymentMode', label: 'Mode' },
                    { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                ]}
                rows={recentCollections}
                emptyMessage={status === 'loading' ? 'Loading collections…' : 'No fee receipts recorded yet.'}
            />

            <FinanceDataTable
                title='Recent Expenses'
                columns={[
                    { key: 'id', label: 'Expense ID' },
                    { key: 'vendor', label: 'Vendor / Narration' },
                    { key: 'department', label: 'Department' },
                    { key: 'category', label: 'Category' },
                    { key: 'amount', label: 'Amount' },
                    { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                ]}
                rows={recentExpenses}
                emptyMessage={status === 'loading' ? 'Loading expenses…' : 'No posted expenses recorded yet.'}
            />
        </section>
    )
}

export default FinanceOverview
