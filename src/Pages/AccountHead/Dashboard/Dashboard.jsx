import { useMemo, useState } from 'react'
import { DataTable, PageHeader, StatusBadge, EnterpriseKpiCard, HierarchyFilterBar, EnterpriseTrendChart, EnterpriseDonutChart } from '../../../Common/ui'
import { useFinance } from '../financeDomain/FinanceContext'
import { formatCurrency, formatDisplayDate } from '../financeDomain/financeHelpers'

const Dashboard = () => {
    const {
        dashboardMetrics,
        receipts = [],
        students = [],
        annualBudget = [],
        financePersistence,
        transactions = [],
    } = useFinance()
    const apiLive = Boolean(financePersistence?.apiEnabled)
    const [filterState, setFilterState] = useState({
        campus: 'All Campuses',
        department: 'Finance & Accounts',
        team: 'All Teams',
        period: 'Today',
    })

    const recentCollectionRows = receipts.slice(0, 10).map((item) => {
        const student = students.find((row) => row.id === item.studentId)
        return {
            id: item.receiptNo || item.id,
            student: student?.name ?? item.studentName ?? item.admissionNo ?? 'Student not linked',
            studentId: student?.admissionNo ?? item.admissionNo ?? item.studentId,
            category: (item.feeHeads || []).join(', ') || 'Student fees',
            amount: formatCurrency(item.amountPaid),
            status: item.status || 'Recorded',
            paymentMode: item.paymentMode || 'Not recorded',
            collectedBy: item.collectedBy || 'Finance',
            collectionDate: formatDisplayDate(item.paymentDate),
        }
    })

    const instrumentSplit = useMemo(() => {
        const buckets = { UPI: 0, BANK: 0, CASH: 0, CHEQUE: 0, OTHER: 0 }
        receipts.forEach((item) => {
            const amount = Number(item.amountPaid) || 0
            const mode = String(item.paymentMode || '').toUpperCase()
            if (mode.includes('UPI')) buckets.UPI += amount
            else if (mode.includes('BANK') || mode.includes('NEFT') || mode.includes('RTGS')) buckets.BANK += amount
            else if (mode.includes('CASH')) buckets.CASH += amount
            else if (mode.includes('CHEQUE')) buckets.CHEQUE += amount
            else buckets.OTHER += amount
        })
        const total = Object.values(buckets).reduce((sum, value) => sum + value, 0) || 1
        return [
            { name: 'Online Netbanking / UPI', value: Number(((buckets.UPI / total) * 100).toFixed(1)), color: '#1E40AF' },
            { name: 'Bank Demand Draft / NEFT', value: Number(((buckets.BANK / total) * 100).toFixed(1)), color: '#3B82F6' },
            { name: 'Direct Counter Cash', value: Number(((buckets.CASH / total) * 100).toFixed(1)), color: '#10B981' },
            { name: 'Parent Cheques', value: Number(((buckets.CHEQUE / total) * 100).toFixed(1)), color: '#F59E0B' },
        ].filter((row) => row.value > 0)
    }, [receipts])

    const payoutRows = useMemo(() => {
        return transactions
            .filter((item) => String(item.direction || '').toUpperCase() === 'OUT')
            .slice(0, 10)
            .map((item) => ({
                id: item.voucherNo || item.transactionNo || item.id,
                department: item.category || item.sourceModule || 'Finance',
                category: item.category || 'Payout',
                vendor: item.narration || item.paymentReference || '—',
                amount: formatCurrency(item.amount),
                date: formatDisplayDate(item.transactionDate),
                status: item.status || 'Posted',
            }))
    }, [transactions])

    const collectionColumns = [
        { key: 'id', label: 'Receipt #', required: true },
        { key: 'student', label: 'Student' },
        { key: 'studentId', label: 'Admission #' },
        { key: 'category', label: 'Fee Heads' },
        { key: 'amount', label: 'Amount' },
        { key: 'paymentMode', label: 'Mode' },
        { key: 'collectionDate', label: 'Date' },
        { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    ]

    const expenseColumns = [
        { key: 'id', label: 'Voucher #', required: true },
        { key: 'department', label: 'Department' },
        { key: 'category', label: 'Expense Head' },
        { key: 'vendor', label: 'Vendor' },
        { key: 'amount', label: 'Amount' },
        { key: 'date', label: 'Incurred Date' },
        { key: 'status', label: 'Status', render: (row) => <StatusBadge status={row.status} /> },
    ]

    return (
        <section className='space-y-6 pb-6 font-inter'>
            {/* Header: Title + Context */}
                        {/* Header: Title */}
            <PageHeader
                title='Finance & Accounts Overview'
            />

            {/* Hierarchical Filter Bar */}
            <HierarchyFilterBar
                onFilterChange={setFilterState}
                showCampus={true}
                showDepartment={false}
                showTeam={false}
            />

            {/* 4 Soft Pastel Blue KPI Cards in Grid (Reference Design Layout) */}
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title='Recorded Collection Today'
                    value={formatCurrency(dashboardMetrics.todaysCollection || 0)}
                    change={apiLive ? 'Live' : 'Offline'}
                    isPositive={true}
                    context='Cash and verified online receipts'
                />
                <EnterpriseKpiCard
                    title='Collection Efficiency'
                    value={`${Number(dashboardMetrics.collectionEfficiency || 0).toFixed(1)}%`}
                    change={apiLive ? 'Live' : 'Offline'}
                    isPositive={true}
                    context='Collected against net demand'
                />
                <EnterpriseKpiCard
                    title='Total Outstanding Fee Dues'
                    value={formatCurrency(dashboardMetrics.overdue || 0)}
                    change={apiLive ? 'Live' : 'Offline'}
                    isPositive={true}
                    context='Overdue instalment balances'
                />
                <EnterpriseKpiCard
                    title='Cheques Pending Clearance'
                    value={formatCurrency(dashboardMetrics.chequePending || 0)}
                    change={apiLive ? 'Live' : 'Offline'}
                    isPositive={false}
                    context='Under clearing or verification'
                />
            </div>

            {/* Analytics Rows */}
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2'>
                    <EnterpriseTrendChart
                        tabs={['Monthly Fee Inflow', 'Collection Velocity', 'Expenditure Outflow']}
                        categories={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
                        dataByTab={{
                            'Monthly Fee Inflow': {
                                current: [120, 280, 240, 210, 310, 360, 420],
                                previous: [100, 240, 210, 190, 270, 320, 380],
                            },
                            'Collection Velocity': {
                                current: [88, 94, 92, 91, 95, 96, 97],
                                previous: [82, 88, 86, 85, 90, 92, 94],
                            },
                            'Expenditure Outflow': {
                                current: [90, 110, 105, 115, 120, 118, 125],
                                previous: [85, 98, 95, 102, 108, 110, 115],
                            },
                        }}
                        height={280}
                    />
                </div>

                <div className='lg:col-span-1'>
                    <EnterpriseDonutChart
                        title='Collection Split by Instrument'
                        data={instrumentSplit.length ? instrumentSplit : [
                            { name: 'No receipts yet', value: 100, color: '#94A3B8' },
                        ]}
                        height={280}
                    />
                </div>
            </div>

            {/* Recent Collections Table */}
            <section className='overflow-hidden rounded-[1.25rem] border border-slate-200/80 bg-white shadow-xs'>
                <div className='border-b border-slate-100 px-5 py-4 flex items-center justify-between'>
                    <div>
                        <h3 className='font-semibold text-slate-900 text-sm'>Recent Fee Collections</h3>
                    </div>
                </div>
                <DataTable caption='Finance receipts' rows={recentCollectionRows} columns={collectionColumns} rowKey='id' emptyTitle='No fee receipts recorded' emptyDescription='A receipt will appear here after it is recorded in fee collection or admission fee clearance.' />
            </section>

            {/* Expense Reference Table */}
            <section className='overflow-hidden rounded-[1.25rem] border border-slate-200/80 bg-white shadow-xs'>
                <div className='border-b border-slate-100 px-5 py-4'>
                    <h3 className='font-semibold text-slate-900 text-sm'>Payment vouchers / outflows</h3>
                </div>
                <DataTable
                    caption='Finance outflows'
                    rows={payoutRows}
                    columns={expenseColumns}
                    rowKey='id'
                    emptyTitle='No outflow vouchers yet'
                    emptyDescription='Posted payment vouchers will appear here from the Finance ledger.'
                />
            </section>
        </section>
    )
}

export default Dashboard
