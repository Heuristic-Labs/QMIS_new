export const ACCOUNTING_SECTIONS = [
    { id: 'day-book', label: 'Day Book' },
    { id: 'online-book', label: 'Online Book' },
    { id: 'general-ledger', label: 'General Ledger' },
    { id: 'cash-book', label: 'Cash Book' },
    { id: 'bank-book', label: 'Bank Book' },
    { id: 'chart-of-accounts', label: 'Chart of Accounts' },
    { id: 'journal-vouchers', label: 'Journal Vouchers' },
    { id: 'bank-reconciliation', label: 'Bank Reconciliation' },
    { id: 'financial-statements', label: 'Financial Statements' },
]

export const DEFAULT_ACCOUNTING_SECTION = 'day-book'

export const ACCOUNTING_YEARS = ['2026–27', '2025–26', '2024–25', '2023–24']

export const GENERAL_LEDGER_ACCOUNTS = []

export const GENERAL_LEDGER_VOUCHER_TYPES = ['All Types', 'Receipt', 'Payment', 'Journal', 'Contra']
export const GENERAL_LEDGER_DEPARTMENTS = ['All Departments', 'Fees', 'Transport', 'Payroll', 'Admin', 'Facilities', 'Accounting']
export const GENERAL_LEDGER_FINANCIAL_YEARS = ACCOUNTING_YEARS

export const GENERAL_LEDGER_REGISTER = []

export const COA_ACCOUNT_TYPES = ['Asset', 'Liability', 'Income', 'Expense', 'Equity']

export const COA_PARENT_ACCOUNTS = []

export const DEFAULT_ADD_ACCOUNT_FORM = {
    accountCode: '',
    accountName: '',
    parentAccount: 'None (Top-level)',
    accountType: 'Expense',
    openingBalance: '',
}

export const COA_ACCOUNT_TREE = []

export const COA_ACCOUNTS = []

export const coaStatusBadgeColor = {
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    Inactive: 'bg-[#EDEEF5] text-[#667085]',
}

export const coaTypeBadgeColor = {
    Asset: 'bg-[#515DEF33] text-[#515DEF]',
    Liability: 'bg-[#FF980033] text-[#FF9800]',
    Income: 'bg-[#4CAF5033] text-[#4CAF50]',
    Expense: 'bg-[#FF572233] text-[#FF5722]',
    Equity: 'bg-[#66708533] text-[#667085]',
}

/** @deprecated Use COA_ACCOUNT_TREE and COA_ACCOUNTS — kept empty (no invented GL totals). */
export const CHART_OF_ACCOUNTS = {
    assets: { title: 'Assets', rows: [] },
    liabilities: { title: 'Liabilities & Equity', rows: [] },
    income: { title: 'Income', rows: [] },
    expenses: { title: 'Expenses', rows: [] },
}

export const JOURNAL_LEDGER_ACCOUNTS = []

export const DEFAULT_JOURNAL_VOUCHER_FORM = {
    date: '',
    voucherNo: '',
    narration: '',
    debitAccount: '',
    creditAccount: '',
    amount: '',
    remarks: '',
}

export const generateJournalVoucherNo = () => `JV-2026-${Date.now().toString().slice(-4)}`

export const JOURNAL_VOUCHERS_REGISTER = []

/** @deprecated Use JOURNAL_VOUCHERS_REGISTER */
export const JOURNAL_VOUCHERS = []

export const BANK_RECONCILIATION_BANKS = ['All Banks', 'SBI Current A/c', 'HDFC Savings A/c']

export const BANK_RECONCILIATION_REGISTER = []

/** @deprecated Use BANK_RECONCILIATION_REGISTER */
export const RECONCILIATION_ITEMS = BANK_RECONCILIATION_REGISTER

export const FINANCIAL_STATEMENT_DEPARTMENTS = ['All Departments', 'Fees', 'Transport', 'Payroll', 'Admin', 'Facilities', 'Accounting']

export const FINANCIAL_STATEMENT_CAMPUSES = ['All Campuses', 'Main Campus', 'North Campus', 'East Campus', 'West Campus', 'South Campus']

export const FINANCIAL_STATEMENT_CARDS = []

export const TRIAL_BALANCE_REGISTER = []

export const PROFIT_LOSS_STATEMENT = []

export const BALANCE_SHEET_STATEMENT = []

export const CASH_FLOW_STATEMENT = []

/** @deprecated Use FINANCIAL_STATEMENT_CARDS */
export const FINANCIAL_STATEMENT_TYPES = ['Income & Expenditure', 'Balance Sheet', 'Receipts & Payments']

/** @deprecated Use PROFIT_LOSS_STATEMENT */
export const INCOME_EXPENDITURE = PROFIT_LOSS_STATEMENT

export const DAY_BOOK_PAYMENT_METHODS = ['All Methods', 'Cash', 'Cheque', 'DD', 'NEFT (Manual)', 'Petty Cash']
export const DAY_BOOK_TRANSACTION_TYPES = ['All Types', 'Income', 'Expense']
export const DAY_BOOK_CHANNELS = ['All Channels', 'Cash', 'Bank']
export const DAY_BOOK_STATUS_FILTERS = ['All Status', 'Posted', 'Draft', 'Pending Verification', 'Pending Clearance']
export const DAY_BOOK_DEPARTMENTS = ['All Departments', 'Fees', 'Transport', 'Admin', 'Facilities', 'Payroll', 'General']
export const DAY_BOOK_LEDGER_ACCOUNTS = []
export const DAY_BOOK_ENTRY_PAYMENT_METHODS = ['Cash', 'Cheque', 'DD', 'NEFT (Manual)', 'Petty Cash']
export const DAY_BOOK_ENTRY_TRANSACTION_TYPES = ['Income', 'Expense']

export const DEFAULT_OFFLINE_ENTRY_FORM = {
    date: '',
    voucherNo: '',
    ledgerAccount: '',
    transactionType: 'Income',
    paymentMethod: 'Cash',
    amount: '',
    description: '',
    remarks: '',
}

export const DAY_BOOK_OPENING_BALANCE = 0

export const DAY_BOOK_REGISTER = []

export const dayBookTransactionTypeBadgeColor = {
    Income: 'bg-[#4CAF5033] text-[#4CAF50]',
    Expense: 'bg-[#FF572233] text-[#FF5722]',
}

export const dayBookStatusBadgeColor = {
    Posted: 'bg-[#4CAF5033] text-[#4CAF50]',
    Draft: 'bg-[#FF980033] text-[#FF9800]',
    'Pending Verification': 'bg-[#515DEF33] text-[#515DEF]',
    'Pending Clearance': 'bg-[#FF980033] text-[#FF9800]',
    DRAFT: 'bg-[#FF980033] text-[#FF9800]',
}

export const parseRupeeAmount = (value) => Number(String(value).replace(/[₹,\s]/g, '')) || 0

export const formatRupeeAmount = (amount) => `₹${amount.toLocaleString('en-IN')}`

export const generateOfflineVoucherNo = () => {
    const suffix = Date.now().toString().slice(-4)
    return `OB-2026-${suffix}`
}

export const ONLINE_BOOK_DATE_RANGES = ['Today', 'This Week', 'This Month', 'Custom Range']
export const ONLINE_BOOK_GATEWAYS = ['All Gateways', 'Razorpay', 'PayU', 'CCAvenue', 'Net Banking Portal']
export const ONLINE_BOOK_PAYMENT_METHODS = ['All Methods', 'UPI', 'Card', 'Net Banking', 'Wallet']
export const ONLINE_BOOK_STATUSES = ['All Status', 'Successful', 'Processing', 'Failed', 'Refunded']

export const ONLINE_BOOK_REGISTER = []

export const SYNC_TRANSACTION_TEMPLATE = {
    dateTime: () => {
        const now = new Date()
        return now.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        })
    },
    dateIso: () => new Date().toISOString().slice(0, 10),
    transactionId: () => `TXN-${Date.now().toString().slice(-7)}`,
    party: 'Synced Payment',
    transactionType: 'Income',
    paymentGateway: 'Razorpay',
    paymentMethod: 'UPI',
    amount: '₹4,800',
    bankReference: 'UPI/SYNC@razorpay/auto',
    status: 'Successful',
    detail: {
        gatewayResponse: 'payment.captured — synced from gateway',
        referenceNumber: () => `RZP-${Date.now().toString().slice(-7)}`,
        paymentDetails: {
            orderId: 'ORD-SYNC-AUTO',
            feeHead: 'Fee Payment',
            paidBy: 'Gateway Sync',
            settlementDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
        },
        refundHistory: [],
        remarks: 'Imported via Sync Transactions.',
    },
}

export const onlineBookTransactionTypeBadgeColor = {
    Income: 'bg-[#4CAF5033] text-[#4CAF50]',
    Expense: 'bg-[#FF572233] text-[#FF5722]',
}

export const onlineBookStatusBadgeColor = {
    Successful: 'bg-[#4CAF5033] text-[#4CAF50]',
    Processing: 'bg-[#FF980033] text-[#FF9800]',
    Failed: 'bg-[#FF572233] text-[#FF5722]',
    Refunded: 'bg-[#515DEF33] text-[#515DEF]',
}

export const CASH_BOOK_OPENING_BALANCE = 0

export const CASH_BOOK_ACCOUNTS = ['All Accounts', 'Cash in Hand', 'Petty Cash — Office', 'Petty Cash — Transport']
export const CASH_BOOK_TRANSACTION_TYPES = ['All Types', 'Receipt', 'Payment', 'Contra']

export const CASH_BOOK_REGISTER = []

export const BANK_BOOK_OPENING_BALANCE = 0

export const BANK_BOOK_BANKS = ['All Banks', 'State Bank of India', 'ICICI Bank']
export const BANK_BOOK_ACCOUNTS = ['All Accounts', 'SBI Current A/c', 'ICICI Savings A/c']

export const BANK_BOOK_REGISTER = []

export const ledgerStatusBadgeColor = {
    Posted: 'bg-[#4CAF5033] text-[#4CAF50]',
    Draft: 'bg-[#FF980033] text-[#FF9800]',
}

export const voucherTypeBadgeColor = {
    Receipt: 'bg-[#515DEF33] text-[#515DEF]',
    Payment: 'bg-[#FF980033] text-[#FF9800]',
    Journal: 'bg-[#66708533] text-[#667085]',
    Contra: 'bg-[#66708533] text-[#667085]',
}

export const voucherStatusBadgeColor = {
    Posted: 'bg-[#4CAF5033] text-[#4CAF50]',
    Draft: 'bg-[#FF980033] text-[#FF9800]',
    'Pending Approval': 'bg-[#515DEF33] text-[#515DEF]',
}

export const reconciliationStatusBadgeColor = {
    Matched: 'bg-[#4CAF5033] text-[#4CAF50]',
    Unmatched: 'bg-[#FF980033] text-[#FF9800]',
    'Pending Reconciliation': 'bg-[#515DEF33] text-[#515DEF]',
}
