import { apiRequest } from '../../../services/apiClient'

const emptyOverview = () => ({
    previousRequests: [],
    previous: 0,
    current: 0,
    actual: 0,
    balance: 0,
    hasPrevious: false,
    source: 'finance-ledger',
})

export const getPreviousBudgetRequests = () => []

export const transportBudgetOverview = async () => {
    try {
        const payload = await apiRequest('/ops/transport-budget-overview')
        return { ...emptyOverview(), ...(payload || {}) }
    } catch {
        return emptyOverview()
    }
}
