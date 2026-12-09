import {
    getCampusMemory,
    hydrateCampusKey,
    loadCampusJson,
    saveCampusJson,
    usesCampusApiForKey,
} from '../../../services/campusJsonStore'

export const BUDGET_THRESHOLD = 75000

export const REQUEST_TYPES = ['Financial Request', 'General Request']

/** Demo seeds retired — never auto-write DEFAULT_REQUESTS. */
const DEFAULT_REQUESTS = []

export const statusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
}

export const requestTypeBadgeColor = {
    'Financial Request': 'bg-[#515DEF33] text-[#515DEF]',
    'General Request': 'bg-[#2196F333] text-[#2196F3]',
}

export const formatAmount = (amount) => (amount != null ? `₹${Number(amount).toLocaleString('en-IN')}` : '—')

export const REQUESTS_STORAGE_KEY = 'schoolerp-jd-approvals-v1'

export function getRequests() {
    if (usesCampusApiForKey(REQUESTS_STORAGE_KEY)) {
        const mem = getCampusMemory(REQUESTS_STORAGE_KEY)
        return Array.isArray(mem) ? mem : []
    }
    const rows = loadCampusJson(REQUESTS_STORAGE_KEY, [])
    return Array.isArray(rows) ? rows : []
}

export function saveRequests(rows) {
    return saveCampusJson(REQUESTS_STORAGE_KEY, rows)
}

export function hydrateRequestsFromApi() {
    if (!usesCampusApiForKey(REQUESTS_STORAGE_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(REQUESTS_STORAGE_KEY, [])
}

export const REQUESTS = DEFAULT_REQUESTS
