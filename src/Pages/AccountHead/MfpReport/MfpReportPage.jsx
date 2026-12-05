import React, { useMemo } from 'react'
import { FeedbackState, PageHeader } from '../../../Common/ui'
import { useFinance } from '../financeDomain/FinanceContext'
import { formatCurrency } from '../financeDomain/financeHelpers'

/**
 * MFP (Management Financial Pack) — interim live summary from the Finance snapshot
 * until the approved report template lands.
 */
const MfpReportPage = () => {
    const {
        dashboardMetrics,
        postedInflow = [],
        annualBudget = [],
        receipts = [],
        students = [],
        financePersistence,
    } = useFinance()
    const apiLive = Boolean(financePersistence?.apiEnabled)

    const budgetTotal = useMemo(
        () => annualBudget.reduce((sum, row) => sum + (Number(row.budget) || 0), 0),
        [annualBudget],
    )
    const actualTotal = useMemo(
        () => annualBudget.reduce((sum, row) => sum + (Number(row.actual) || 0), 0),
        [annualBudget],
    )
    const inflowTotal = useMemo(
        () => postedInflow.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
        [postedInflow],
    )

    return (
        <section className='space-y-4'>
            <PageHeader title='MFP report' />

            {!apiLive ? (
                <FeedbackState
                    kind='empty'
                    title='No finance data loaded'
                    description='Sign in with Finance access to view the management pack summary.'
                />
            ) : (
                <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                    <div className='rounded-2xl border border-slate-200 bg-white p-4'>
                        <p className='text-xs font-semibold text-slate-500'>Posted inflows</p>
                        <p className='mt-2 text-2xl font-bold text-slate-900'>{formatCurrency(inflowTotal)}</p>
                        <p className='text-xs text-slate-400 mt-1'>{postedInflow.length} posted transactions</p>
                    </div>
                    <div className='rounded-2xl border border-slate-200 bg-white p-4'>
                        <p className='text-xs font-semibold text-slate-500'>Receipts issued</p>
                        <p className='mt-2 text-2xl font-bold text-slate-900'>{receipts.length}</p>
                        <p className='text-xs text-slate-400 mt-1'>{students.length} finance students linked</p>
                    </div>
                    <div className='rounded-2xl border border-slate-200 bg-white p-4'>
                        <p className='text-xs font-semibold text-slate-500'>Annual budget</p>
                        <p className='mt-2 text-2xl font-bold text-slate-900'>{formatCurrency(budgetTotal)}</p>
                        <p className='text-xs text-slate-400 mt-1'>Actual {formatCurrency(actualTotal)}</p>
                    </div>
                    <div className='rounded-2xl border border-slate-200 bg-white p-4'>
                        <p className='text-xs font-semibold text-slate-500'>Collection efficiency</p>
                        <p className='mt-2 text-2xl font-bold text-slate-900'>
                            {Number(dashboardMetrics?.collectionEfficiency || 0).toFixed(1)}%
                        </p>
                        <p className='text-xs text-slate-400 mt-1'>
                            Outstanding {formatCurrency(dashboardMetrics?.overdue || 0)}
                        </p>
                    </div>
                </div>
            )}
        </section>
    )
}

export default MfpReportPage
