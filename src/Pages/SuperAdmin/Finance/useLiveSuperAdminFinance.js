import { useEffect, useState } from 'react'
import { hydrateEnrolledStudentsFromApi } from '../../../Common/StudentDatabase/enrolledStudentsData'
import { getStudentsList } from '../../../Common/StudentDatabase/studentDatabaseData'
import { getAccessToken, isApiFinanceEnabled } from '../../../services/apiClient'
import { pullFinanceState } from '../../../services/financeApi'
import { TRANSACTION_DIRECTIONS, TRANSACTION_STATUSES } from '../../AccountHead/financeDomain/financeConstants'
import { formatCurrency, formatDisplayDate, toIsoDate } from '../../AccountHead/financeDomain/financeHelpers'
import {
    buildCollectionSplit,
    buildExpenditureBreakdownFromTransactions,
    buildFeeQuickStats,
    buildMoneyFlowSources,
    buildMonthlyFlowTrend,
} from '../../AccountHead/financeDomain/financeLiveViews'
import { getPendingApprovalCount, hydrateApprovalsFromApi } from '../Approvals/approvalsData'
import { FINANCE_SECTIONS, claimStatusBadgeColor, feeStructureStatusBadgeColor, fleetStatusBadgeColor, transactionStatusBadgeColor } from './financeOverviewData'

const sum = (items, getter) => items.reduce((acc, item) => acc + (Number(getter(item)) || 0), 0)

const buildLiveFinanceModel = (rawData, enrolledStudents, pendingApprovalCount) => {
    const data = rawData?.data || rawData || {}
    const students = Array.isArray(data.students) && data.students.length
        ? data.students
        : (Array.isArray(enrolledStudents) ? enrolledStudents : [])
    const studentById = new Map(students.map((s) => [String(s.id), s]))
    const categoryById = new Map((data.feeCategories || []).map((c) => [String(c.id), c]))

    const feeStructures = Array.isArray(data.feeStructures) ? data.feeStructures : []
    const feeCategories = Array.isArray(data.feeCategories) ? data.feeCategories : []
    const installments = Array.isArray(data.installments) ? data.installments : []
    const receipts = Array.isArray(data.receipts) ? data.receipts : []
    const transactions = Array.isArray(data.transactions) ? data.transactions : []
    const wallets = Array.isArray(data.wallets) ? data.wallets : []
    const transportFleet = Array.isArray(data.transportFleet) ? data.transportFleet : []
    const transportMaintenance = Array.isArray(data.transportMaintenance) ? data.transportMaintenance : []
    const glEntries = Array.isArray(data.glEntries) ? data.glEntries : []
    const journalVouchers = Array.isArray(data.journalVouchers) ? data.journalVouchers : []
    const chartOfAccounts = Array.isArray(data.chartOfAccounts) ? data.chartOfAccounts : []
    const bankAccounts = Array.isArray(data.bankAccounts) ? data.bankAccounts : []
    const reconciliationItems = Array.isArray(data.reconciliationItems) ? data.reconciliationItems : []

    const todayIso = toIsoDate(new Date())
    const todaysReceipts = receipts.filter((r) => toIsoDate(r.paymentDate || r.createdAt) === todayIso)
    const todaysCollection = sum(todaysReceipts, (r) => r.amountPaid ?? r.amount)
    const pendingFees = sum(installments, (row) => row.balanceAmount)

    const posted = transactions.filter((row) => !row.status || row.status === TRANSACTION_STATUSES.POSTED)
    const postedIn = posted.filter((row) => row.direction !== TRANSACTION_DIRECTIONS.OUT)
    const postedOut = posted.filter((row) => row.direction === TRANSACTION_DIRECTIONS.OUT)
    const totalInflow = sum(postedIn, (r) => r.amount)
    const totalOutflow = sum(postedOut, (r) => r.amount)
    const netSurplus = totalInflow - totalOutflow

    const trend = buildMonthlyFlowTrend(transactions, 6)
    const collectionSplit = buildCollectionSplit(receipts)
    const feeQuickStats = buildFeeQuickStats({
        feeStructures,
        feeCategories,
        students,
        installments,
    })

    const recentCollections = [...receipts]
        .sort((a, b) => String(b.paymentDate || b.createdAt || '').localeCompare(String(a.paymentDate || a.createdAt || '')))
        .slice(0, 10)
        .map((r) => {
            const st = studentById.get(String(r.studentId))
            return {
                id: r.receiptNo || r.id || '—',
                student: st?.name || r.studentName || 'Student not linked',
                category: (r.feeHeads || []).join(', ') || r.category || 'Student fees',
                amount: formatCurrency(r.amountPaid ?? r.amount ?? 0),
                paymentMode: r.paymentMode || '—',
                status: r.status || 'Paid',
            }
        })

    const recentExpenses = [...postedOut]
        .sort((a, b) => String(b.transactionDate || b.date || b.createdAt || '').localeCompare(String(a.transactionDate || a.date || a.createdAt || '')))
        .slice(0, 10)
        .map((tx) => ({
            id: tx.voucherNo || tx.reference || tx.id || '—',
            vendor: tx.narration || tx.paidTo || tx.vendor || '—',
            department: tx.sourceModule || tx.department || 'Finance',
            category: tx.category || 'Expense',
            amount: formatCurrency(tx.amount || 0),
            status: tx.status || 'POSTED',
        }))

    const feeStructureRows = feeStructures.map((fs) => {
        const cat = categoryById.get(String(fs.feeCategoryId))
        return {
            id: fs.id || '—',
            grade: fs.className || '—',
            term: `${fs.academicYear || '—'} · ${cat?.name || fs.frequency || 'Fee'}`,
            total: formatCurrency(fs.amount || 0),
            status: fs.status || 'Active',
        }
    })

    const feeTxnRows = installments.slice(0, 20).map((ins) => {
        const st = studentById.get(String(ins.studentId))
        return {
            id: ins.id || '—',
            student: st?.name || ins.studentId || '—',
            className: st?.className || '—',
            paid: formatCurrency(ins.paidAmount || 0),
            balance: formatCurrency(ins.balanceAmount || 0),
            status: ins.status || 'Pending',
        }
    })

    const incomeRegisterRows = postedIn.slice(0, 25).map((tx) => ({
        id: tx.voucherNo || tx.id || '—',
        date: formatDisplayDate(tx.transactionDate || tx.date || tx.createdAt),
        source: tx.category || tx.sourceModule || 'Collection',
        reference: tx.reference || tx.narration || '—',
        mode: tx.paymentMode || '—',
        amount: formatCurrency(tx.amount || 0),
        status: tx.status || 'POSTED',
    }))

    const expenseRegisterRows = postedOut.slice(0, 25).map((tx) => ({
        id: tx.voucherNo || tx.id || '—',
        date: formatDisplayDate(tx.transactionDate || tx.date || tx.createdAt),
        category: tx.category || 'Expense',
        paidTo: tx.narration || tx.paidTo || '—',
        amount: formatCurrency(tx.amount || 0),
        status: tx.status || 'POSTED',
    }))

    const moneySources = buildMoneyFlowSources(transactions)
    const expenditureBreakdown = buildExpenditureBreakdownFromTransactions(transactions)
    const incomeBreakdown = moneySources.moneyIn.map((item) => ({
        category: item.label,
        amount: item.amount,
        percent: `${item.value}%`,
        vsLastTerm: '—',
    }))

    const sectionSummary = (sectionKey) => {
        switch (sectionKey) {
            case 'fees':
                return [
                    { label: 'Academic Year', value: feeQuickStats.academicYear },
                    { label: 'Grades Configured', value: feeQuickStats.gradesConfigured },
                    { label: 'Fee Categories', value: feeQuickStats.feeCategories },
                    { label: 'Installments', value: String(installments.length) },
                ]
            case 'collections':
                return [
                    { label: 'Posted Inflow', value: formatCurrency(totalInflow) },
                    { label: 'Posted Outflow', value: formatCurrency(totalOutflow) },
                    { label: 'Receipts Issued', value: String(receipts.length) },
                    { label: 'Net Balance', value: formatCurrency(netSurplus) },
                ]
            case 'wallets':
                return [
                    { label: 'Active Wallets', value: String(wallets.length) },
                    { label: 'Total Balance', value: formatCurrency(sum(wallets, (w) => w.balance)) },
                    { label: 'Zero / Inactive', value: String(wallets.filter((w) => Number(w.balance || 0) <= 0).length) },
                    { label: 'Recharges Logged', value: String(Array.isArray(data.walletRecharges) ? data.walletRecharges.length : 0) },
                ]
            case 'transport':
                return [
                    { label: 'Fleet Snapshot Rows', value: String(transportFleet.length) },
                    { label: 'Maintenance Logs', value: String(transportMaintenance.length) },
                    { label: 'Compliance Rows', value: String(Array.isArray(data.transportCompliance) ? data.transportCompliance.length : 0) },
                    { label: 'Salary Lines', value: String(Array.isArray(data.transportSalaries) ? data.transportSalaries.length : 0) },
                ]
            case 'accounting':
                return [
                    { label: 'Chart of Accounts', value: String(chartOfAccounts.length) },
                    { label: 'GL Entries', value: String(glEntries.length) },
                    { label: 'Journal Vouchers', value: String(journalVouchers.length) },
                    { label: 'Pending Recon', value: String(reconciliationItems.filter((i) => !i.reconciled).length) },
                ]
            case 'reports':
                return [
                    { label: 'Total Inflow', value: formatCurrency(totalInflow) },
                    { label: 'Total Expenditure', value: formatCurrency(totalOutflow) },
                    { label: 'Net Surplus', value: formatCurrency(netSurplus) },
                    { label: 'Pending Dues', value: formatCurrency(pendingFees) },
                ]
            default:
                return []
        }
    }

    const sectionTables = (sectionKey) => {
        switch (sectionKey) {
            case 'fees':
                return [
                    {
                        title: 'Fee Structures',
                        columns: [
                            { key: 'id', label: 'Structure ID' },
                            { key: 'grade', label: 'Grade' },
                            { key: 'term', label: 'Session & Category' },
                            { key: 'total', label: 'Amount' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: feeStructureStatusBadgeColor },
                        ],
                        rows: feeStructureRows,
                    },
                    {
                        title: 'Student Fee Installments',
                        columns: [
                            { key: 'id', label: 'Installment ID' },
                            { key: 'student', label: 'Student' },
                            { key: 'className', label: 'Class' },
                            { key: 'paid', label: 'Paid' },
                            { key: 'balance', label: 'Balance' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                        ],
                        rows: feeTxnRows,
                    },
                ]
            case 'collections':
                return [
                    {
                        title: 'Posted Income Register',
                        columns: [
                            { key: 'id', label: 'Voucher / Ref' },
                            { key: 'date', label: 'Date' },
                            { key: 'source', label: 'Source' },
                            { key: 'reference', label: 'Narration / Ref' },
                            { key: 'mode', label: 'Mode' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                        ],
                        rows: incomeRegisterRows,
                    },
                    {
                        title: 'Posted Expense Register',
                        columns: [
                            { key: 'id', label: 'Voucher / Ref' },
                            { key: 'date', label: 'Date' },
                            { key: 'category', label: 'Category' },
                            { key: 'paidTo', label: 'Narration' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                        ],
                        rows: expenseRegisterRows,
                    },
                ]
            case 'wallets':
                return [
                    {
                        title: 'User Wallets (Finance Snapshot)',
                        columns: [
                            { key: 'walletId', label: 'Wallet ID' },
                            { key: 'name', label: 'Name' },
                            { key: 'role', label: 'Role' },
                            { key: 'balance', label: 'Balance' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: transactionStatusBadgeColor },
                        ],
                        rows: wallets.map((w, idx) => ({
                            id: w.id || w.walletId || idx,
                            walletId: w.walletId || w.id || '—',
                            name: w.name || w.userName || '—',
                            role: w.role || '—',
                            balance: formatCurrency(w.balance || 0),
                            status: w.status || 'Active',
                        })),
                    },
                ]
            case 'transport':
                return [
                    {
                        title: 'Transport Fleet (Finance Snapshot)',
                        columns: [
                            { key: 'regNo', label: 'Reg. No.' },
                            { key: 'type', label: 'Type' },
                            { key: 'route', label: 'Route' },
                            { key: 'driver', label: 'Driver' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: fleetStatusBadgeColor },
                        ],
                        rows: transportFleet.map((v, idx) => ({
                            id: v.id || v.regNo || idx,
                            regNo: v.regNo || v.vehicleNumber || '—',
                            type: v.type || v.vehicleType || '—',
                            route: v.route || v.routeName || '—',
                            driver: v.driver || v.driverName || '—',
                            status: v.status || 'Active',
                        })),
                    },
                    {
                        title: 'Transport Maintenance / Claims (Finance Snapshot)',
                        columns: [
                            { key: 'id', label: 'Entry ID' },
                            { key: 'vehicle', label: 'Vehicle' },
                            { key: 'type', label: 'Type' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'status', label: 'Status', badge: true, badgeMap: claimStatusBadgeColor },
                        ],
                        rows: transportMaintenance.map((m, idx) => ({
                            id: m.id || idx,
                            vehicle: m.vehicle || m.vehicleNumber || '—',
                            type: m.type || m.serviceType || 'Maintenance',
                            amount: formatCurrency(m.amount || m.cost || 0),
                            status: m.status || 'Recorded',
                        })),
                    },
                ]
            case 'accounting':
                return [
                    {
                        title: 'Bank Accounts & Ledgers',
                        columns: [
                            { key: 'id', label: 'Account ID' },
                            { key: 'account', label: 'Bank / Account' },
                            { key: 'branch', label: 'Branch / IFSC' },
                            { key: 'balance', label: 'Opening / Balance' },
                        ],
                        rows: bankAccounts.map((b, idx) => ({
                            id: b.id || idx,
                            account: b.bankName || b.name || '—',
                            branch: [b.accountNumber, b.ifsc].filter(Boolean).join(' · ') || '—',
                            balance: formatCurrency(b.openingBalance || b.balance || 0),
                        })),
                    },
                    {
                        title: 'General Ledger & Journal Vouchers',
                        columns: [
                            { key: 'id', label: 'Entry ID' },
                            { key: 'date', label: 'Date' },
                            { key: 'account', label: 'Account' },
                            { key: 'debit', label: 'Debit' },
                            { key: 'credit', label: 'Credit' },
                        ],
                        rows: (glEntries.length ? glEntries : journalVouchers).slice(0, 30).map((e, idx) => ({
                            id: e.id || e.voucherNo || idx,
                            date: formatDisplayDate(e.date || e.transactionDate || e.createdAt),
                            account: e.accountName || e.account || e.narration || '—',
                            debit: formatCurrency(e.debit || 0),
                            credit: formatCurrency(e.credit || 0),
                        })),
                    },
                ]
            case 'reports':
                return [
                    {
                        title: 'Income Sources (Posted IN)',
                        columns: [
                            { key: 'category', label: 'Category' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'percent', label: 'Relative Share' },
                            { key: 'vsLastTerm', label: 'Trend' },
                        ],
                        rows: incomeBreakdown,
                    },
                    {
                        title: 'Expenditure Breakdown (Posted OUT)',
                        columns: [
                            { key: 'category', label: 'Category' },
                            { key: 'amount', label: 'Amount' },
                            { key: 'percent', label: 'Share' },
                            { key: 'vsLastTerm', label: 'vs Prior 90d' },
                        ],
                        rows: expenditureBreakdown,
                    },
                ]
            default:
                return []
        }
    }

    return {
        overviewSummary: [
            { label: "Today's Collection", value: formatCurrency(todaysCollection), sub: `${todaysReceipts.length} receipts today` },
            { label: 'Pending Fees', value: formatCurrency(pendingFees), sub: `${installments.length} installments` },
            { label: 'Posted Inflow (All)', value: formatCurrency(totalInflow), sub: `${receipts.length} total receipts` },
            { label: 'Net Surplus (All)', value: formatCurrency(netSurplus), sub: `Outflow: ${formatCurrency(totalOutflow)}` },
            { label: 'Pending Approvals', value: String(pendingApprovalCount), sub: 'Super Admin inbox' },
        ],
        trend: {
            labels: trend.labels,
            income: trend.inflowLakhs,
            expenditure: trend.outflowLakhs,
        },
        collectionSplit,
        recentCollections,
        recentExpenses,
        sectionMeta: (key) => FINANCE_SECTIONS.find((s) => s.key === key) ?? FINANCE_SECTIONS[0],
        sectionSummary,
        sectionTables,
    }
}

export const useLiveSuperAdminFinance = () => {
    const apiMode = isApiFinanceEnabled() && Boolean(getAccessToken())
    const [reloadKey, setReloadKey] = useState(0)
    const [state, setState] = useState({ key: -1, status: 'idle', model: null, error: '' })

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        Promise.all([
            pullFinanceState(),
            hydrateApprovalsFromApi().then(() => getPendingApprovalCount()).catch(() => getPendingApprovalCount()),
            hydrateEnrolledStudentsFromApi().then(() => getStudentsList()).catch(() => getStudentsList()),
        ])
            .then(([financeWrap, pendingCount, enrolledStudents]) => {
                if (cancelled) return
                setState({
                    key: reloadKey,
                    status: 'ready',
                    model: buildLiveFinanceModel(financeWrap, enrolledStudents, pendingCount),
                    error: '',
                })
            })
            .catch((err) => {
                if (cancelled) return
                setState({
                    key: reloadKey,
                    status: 'error',
                    model: buildLiveFinanceModel({}, [], 0),
                    error: err?.message || 'Could not load finance state from server.',
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const current = state.key === reloadKey
    return {
        apiMode,
        status: !apiMode ? 'demo' : current ? state.status : 'loading',
        model: current && state.model ? state.model : buildLiveFinanceModel({}, [], 0),
        error: current ? state.error : '',
        reload: () => setReloadKey((k) => k + 1),
    }
}
