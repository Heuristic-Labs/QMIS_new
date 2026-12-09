export const parseRupeeAmount = (value) => Number(String(value).replace(/[₹,\s]/g, '')) || 0

export const formatRupeeAmount = (amount) => `₹${amount.toLocaleString('en-IN')}`

export const getInitials = (name) => name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const WALLET_TABS = [
    { id: 'wallet-overview', label: 'Wallet Overview' },
    { id: 'user-wallets', label: 'User Wallets' },
    { id: 'recharge-records', label: 'Recharge Records' },
    { id: 'spending-history', label: 'Spending History' },
    { id: 'recharge-options', label: 'Recharge Options' },
]

export const WALLET_ROLE_FILTERS = ['All Roles', 'Students', 'Staff', 'Parents']

export const WALLET_ROLE_VALUES = {
    Students: 'Student',
    Staff: 'Staff',
    Parents: 'Parent',
}

export const matchesWalletRole = (role, roleFilter) => (
    roleFilter === 'All Roles' || role === WALLET_ROLE_VALUES[roleFilter]
)

export const OVERVIEW_SUMMARY = []

export const BALANCE_BY_ROLE = []

export const SPEND_CATEGORIES = []

export const USER_WALLETS_SUMMARY = []

export const USER_WALLETS = []

export const RECHARGE_SUMMARY = []

export const RECHARGE_RECORDS = []

export const SPENDING_SUMMARY = []

export const SPENDING_HISTORY = []

export const RECHARGE_METHODS = []

export const walletStatusBadgeColor = {
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    'Zero Balance': 'bg-[#66708533] text-[#667085]',
    Flagged: 'bg-[#FF572233] text-[#FF5722]',
    Frozen: 'bg-[#FF572233] text-[#FF5722]',
}

export const methodStatusBadgeColor = {
    Enabled: 'bg-[#4CAF5033] text-[#4CAF50]',
    Disabled: 'bg-[#66708533] text-[#667085]',
}
