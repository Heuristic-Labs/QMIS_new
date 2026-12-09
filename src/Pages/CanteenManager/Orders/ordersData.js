import {
    hydrateCampusKey,
    loadCampusJson,
    getCampusMemory,
    persistCampusJson,
    usesCampusApiForKey,
} from '../../../services/campusJsonStore'

/** Empty seed — never invent Paid demo orders in API mode. */
const DEFAULT_ORDERS = []

export const paymentStatusBadgeColor = {
    Paid: 'bg-[#4CAF5033] text-[#4CAF50]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Failed: 'bg-[#FF000033] text-[#FF0000]',
}

export const orderStatusBadgeColor = {
    Preparing: 'bg-[#2196F333] text-[#2196F3]',
    Ready: 'bg-[#FF980033] text-[#FF9800]',
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
    Cancelled: 'bg-[#FF000033] text-[#FF0000]',
}

export const ORDERS_STORAGE_KEY = 'schoolerp-canteen-orders-v1'

export function getOrders() {
    if (usesCampusApiForKey(ORDERS_STORAGE_KEY)) {
        const mem = getCampusMemory(ORDERS_STORAGE_KEY)
        return Array.isArray(mem) ? mem : []
    }
    const rows = loadCampusJson(ORDERS_STORAGE_KEY, [])
    return Array.isArray(rows) ? rows : []
}

/**
 * Persist orders to ops API when enabled. Resolves true only after a confirmed write
 * (or offline localStorage write). Never treat a failed API replace as success.
 */
export async function saveOrders(rows) {
    const result = await persistCampusJson(ORDERS_STORAGE_KEY, rows)
    if (!result?.success) {
        const err = new Error(result?.message || 'Canteen order could not be saved to the server.')
        err.api = Boolean(result?.api)
        throw err
    }
    return true
}

export function hydrateOrdersFromApi() {
    if (!usesCampusApiForKey(ORDERS_STORAGE_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(ORDERS_STORAGE_KEY, [])
}

export const ORDERS = DEFAULT_ORDERS
