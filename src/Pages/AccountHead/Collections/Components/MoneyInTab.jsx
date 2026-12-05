import { useMemo, useState } from 'react'
import { DataTable, DataToolbar, StatusBadge } from '../../../../Common/ui'
import { paymentModeLabel, TRANSACTION_STATUSES } from '../../financeDomain/financeConstants'
import { useFinance } from '../../financeDomain/FinanceContext'
import { formatCurrency, formatDisplayDate } from '../../financeDomain/financeHelpers'
import { SummaryCards } from './CollectionsShared'

const SOURCE_FILTERS = ['All Sources', 'Student Fees', 'Transport Fees', 'Canteen', 'Donations', 'Other']

const columns = [
    { key: 'date', label: 'Date' },
    { key: 'source', label: 'Source', required: true, render: (row) => <span className='font-semibold text-[var(--erp-ink)]'>{row.source}</span> },
    { key: 'reference', label: 'Reference', render: (row) => <span className='font-mono text-xs'>{row.reference}</span> },
    { key: 'mode', label: 'Mode' },
    { key: 'amount', label: 'Amount', render: (row) => <span className='font-semibold text-[var(--erp-green)]'>{row.amount}</span> },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
]

const MoneyInTab = () => {
    const { postedInflow, students, receipts = [] } = useFinance()
    const [query, setQuery] = useState('')
    const [source, setSource] = useState(SOURCE_FILTERS[0])

    const liveRows = useMemo(() => {
        if (postedInflow.length) {
            return postedInflow.map((item) => ({
                id: item.id,
                date: formatDisplayDate(item.transactionDate),
                source: item.category || 'Student Fees',
                reference: item.receiptNo || item.transactionNo,
                mode: paymentModeLabel(item.paymentMode),
                amount: `+${formatCurrency(item.amount)}`,
                status: item.status === TRANSACTION_STATUSES.POSTED ? 'Cleared' : item.status,
                student: students.find((row) => row.id === item.studentId)?.name || item.admissionNo,
            }))
        }
        // Fallback: show issued receipts when no transaction rows yet (e.g. admission desk collections).
        return receipts.map((item) => ({
            id: item.id || item.receiptNo,
            date: formatDisplayDate(item.paymentDate),
            source: (item.feeHeads || []).join(', ') || 'Student Fees',
            reference: item.receiptNo,
            mode: paymentModeLabel(item.paymentMode),
            amount: `+${formatCurrency(item.amountPaid)}`,
            status: item.status || 'Issued',
            student: students.find((row) => row.id === item.studentId)?.name || item.studentName || item.admissionNo,
        }))
    }, [postedInflow, receipts, students])

    const summaryCards = useMemo(() => {
        const total = liveRows.reduce((sum, row) => {
            const raw = String(row.amount || '').replace(/[^\d.-]/g, '')
            return sum + (Number(raw) || 0)
        }, 0)
        return [
            { label: 'Total Collections', value: formatCurrency(total), sub: `${liveRows.length} rows`, iconTone: 'success' },
            { label: 'Fee Collections', value: String(postedInflow.length), sub: 'Posted transactions', iconTone: 'info' },
            { label: 'Non-fee Income', value: String(receipts.length), sub: 'Issued receipts', iconTone: 'info' },
        ]
    }, [liveRows, postedInflow.length, receipts.length])

    const filteredRows = useMemo(() => liveRows.filter((row) => {
        if (source !== SOURCE_FILTERS[0] && row.source !== source) return false
        const normalizedQuery = query.trim().toLowerCase()
        if (!normalizedQuery) return true
        return [row.date, row.source, row.reference, row.mode, row.amount, row.status, row.student].join(' ').toLowerCase().includes(normalizedQuery)
    }), [liveRows, query, source])

    return (
        <div className='space-y-5'>
            <SummaryCards cards={summaryCards} />

            <section className='overflow-hidden rounded-[var(--erp-radius-surface)] border border-[var(--erp-line)] bg-white' aria-labelledby='live-inflow-title'>
                <div className='px-4 pt-4 sm:px-5'>
                    <h3 id='live-inflow-title' className='text-base font-semibold text-[var(--erp-ink)]'>Inflows</h3>
                </div>
                <DataToolbar query={query} onQueryChange={setQuery} searchLabel='Search inflows' searchPlaceholder='Reference, source, student or amount…' resultCount={filteredRows.length} onReset={() => { setQuery(''); setSource(SOURCE_FILTERS[0]) }} filters={(
                    <label className='grid gap-1 text-xs font-semibold text-[var(--erp-slate)]'>Source
                        <select value={source} onChange={(event) => setSource(event.target.value)} className='min-h-10 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm'>{SOURCE_FILTERS.map((item) => <option key={item}>{item}</option>)}</select>
                    </label>
                )} />
                <DataTable
                    caption='Finance inflows'
                    rows={filteredRows}
                    columns={columns}
                    rowKey='id'
                    emptyTitle='No inflows recorded'
                    emptyDescription='Record a fee collection or admission fee clearance to populate this register.'
                />
            </section>
        </div>
    )
}

export default MoneyInTab
