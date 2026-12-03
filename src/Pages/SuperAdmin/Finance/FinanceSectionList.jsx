import React, { useMemo } from 'react'
import { RefreshCw } from 'lucide-react'
import { IntegrationNotice } from '../../../Common/ui'
import FinanceDataTable from './Components/FinanceDataTable'
import { getSectionMeta, getSectionSummary, getSectionTables } from './financeOverviewData'
import { useLiveSuperAdminFinance } from './useLiveSuperAdminFinance'

const FinanceSectionList = ({ sectionKey }) => {
    const { apiMode, status, model, error, reload } = useLiveSuperAdminFinance()

    const meta = useMemo(
        () => (apiMode ? model.sectionMeta(sectionKey) : getSectionMeta(sectionKey)),
        [apiMode, model, sectionKey],
    )
    const summary = useMemo(
        () => (apiMode ? model.sectionSummary(sectionKey) : getSectionSummary(sectionKey)),
        [apiMode, model, sectionKey],
    )
    const tables = useMemo(
        () => (apiMode ? model.sectionTables(sectionKey) : getSectionTables(sectionKey)),
        [apiMode, model, sectionKey],
    )

    if (!meta || sectionKey === 'overview') {
        return null
    }

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                <div>
                    <h1 className='text-2xl font-semibold text-black'>{meta.label}</h1>
                    <p className='text-sm text-[#667085] mt-1'>
                        Read-only financial oversight aggregated from Account Head finance modules.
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
                title={apiMode ? `Live ${meta.label} (PostgreSQL)` : `Browser sample ${meta.label.toLowerCase()}`}
                description={apiMode
                    ? 'Derived strictly from /api/v1/finance/state in PostgreSQL.'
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

            {summary.length > 0 && (
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                    {summary.map((item) => (
                        <div key={item.label} className='bg-white rounded-2xl shadow-md p-4'>
                            <p className='text-sm font-medium text-[#808080]'>{item.label}</p>
                            <p className='text-2xl font-semibold text-[#515DEF] mt-2'>
                                {status === 'loading' ? '…' : item.value}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {tables.map((table) => (
                <FinanceDataTable
                    key={table.title}
                    title={table.title}
                    columns={table.columns}
                    rows={table.rows}
                    emptyMessage={status === 'loading' ? 'Loading records…' : 'No records in PostgreSQL finance snapshot yet.'}
                />
            ))}
        </section>
    )
}

export default FinanceSectionList
