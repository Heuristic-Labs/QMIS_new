export const COLLECTIONS_TABS = [
    { id: 'overview', label: 'Overview' },
    { id: 'money-in', label: 'Money In — Sources' },
    { id: 'money-out', label: 'Money Out — Expenses' },
    { id: 'transaction-timeline', label: 'Transaction Timeline' },
    { id: 'cash-flow-trends', label: 'Cash Flow Trends' },
]

export const COLLECTIONS_PERIODS = ['This Month', 'This Term', 'This Year']

export const OVERVIEW_SUMMARY = []
export const MONEY_IN_SOURCES = []
export const MONEY_OUT_SOURCES = []
export const INFLOW_OUTFLOW_TREND = { labels: [], inflow: [], outflow: [] }
export const MONEY_IN_SUMMARY = []
export const INCOME_REGISTER = []
export const MONEY_OUT_SUMMARY = []
export const EXPENSE_REGISTER = []
export const TRANSACTION_TIMELINE = []
export const CASH_FLOW_SUMMARY = []
export const SPENDING_PATTERN = []

export const incomeStatusBadgeColor = {
    Cleared: 'bg-[#4CAF5033] text-[#4CAF50]',
    Processing: 'bg-[#FF980033] text-[#FF9800]',
}

export const expenseStatusBadgeColor = {
    Paid: 'bg-[#4CAF5033] text-[#4CAF50]',
    Processing: 'bg-[#FF980033] text-[#FF9800]',
    'Approved · Pending payout': 'bg-[#FF980033] text-[#FF9800]',
}
