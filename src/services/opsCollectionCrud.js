/**
 * Shared helpers: persist module-service payloads on /api/v1/ops/{collection}
 * when campus ops API auth is available. Returns null when ops is offline so
 * callers can fall back to the legacy mock apiClient path.
 */
import {
    canUseOpsApi,
    listOpsCollectionApi,
    replaceOpsCollectionApi,
    stripOpsMeta,
    upsertOpsItemApi,
    deleteOpsItemApi,
    OPS_ITEM_UPSERT_COLLECTIONS,
} from './opsApi.js'
import { createSuccessResponse, createErrorResponse } from './api/responseEnvelope.js'

export const opsOnline = () => canUseOpsApi()

const asList = (rows) => (Array.isArray(rows) ? rows.map(stripOpsMeta) : [])

export async function opsGetAll(collection) {
    if (!opsOnline()) return null
    try {
        const rows = await listOpsCollectionApi(collection)
        return createSuccessResponse(asList(rows))
    } catch (err) {
        return createErrorResponse(err)
    }
}

export async function opsGetById(collection, id) {
    const all = await opsGetAll(collection)
    if (!all) return null
    if (!all.success) return all
    const row = (all.data || []).find((item) => String(item.id) === String(id))
    if (!row) return createErrorResponse('Record not found')
    return createSuccessResponse(row)
}

export async function opsReplaceAll(collection, items) {
    if (!opsOnline()) return null
    try {
        const saved = await replaceOpsCollectionApi(collection, items)
        return createSuccessResponse(asList(saved))
    } catch (err) {
        return createErrorResponse(err)
    }
}

export async function opsUpsertItem(collection, item) {
    if (!opsOnline()) return null
    const id = item?.id
    if (!id) return createErrorResponse('Record id is required')
    try {
        if (OPS_ITEM_UPSERT_COLLECTIONS.has(collection)) {
            const saved = await upsertOpsItemApi(collection, id, item)
            return createSuccessResponse(stripOpsMeta(saved) || item)
        }
        const listed = await listOpsCollectionApi(collection)
        const rows = asList(listed)
        const idx = rows.findIndex((row) => String(row.id) === String(id))
        const next = idx >= 0
            ? rows.map((row, i) => (i === idx ? { ...row, ...item, id } : row))
            : [...rows, { ...item, id }]
        await replaceOpsCollectionApi(collection, next)
        return createSuccessResponse({ ...item, id })
    } catch (err) {
        return createErrorResponse(err)
    }
}

export async function opsCreate(collection, item, idFactory) {
    if (!opsOnline()) return null
    const id = item.id || (typeof idFactory === 'function' ? idFactory() : item.id)
    return opsUpsertItem(collection, { ...item, id })
}

export async function opsDelete(collection, id) {
    if (!opsOnline()) return null
    try {
        if (OPS_ITEM_UPSERT_COLLECTIONS.has(collection)) {
            await deleteOpsItemApi(collection, id)
            return createSuccessResponse({ id, deleted: true })
        }
        const listed = await listOpsCollectionApi(collection)
        const rows = asList(listed).filter((row) => String(row.id) !== String(id))
        await replaceOpsCollectionApi(collection, rows)
        return createSuccessResponse({ id, deleted: true })
    } catch (err) {
        return createErrorResponse(err)
    }
}

export function filterParams(rows, params = {}) {
    if (!params || typeof params !== 'object') return rows
    return rows.filter((row) =>
        Object.entries(params).every(([key, val]) => {
            if (val === undefined || val === null || val === '' || val === 'ALL') return true
            return String(row?.[key] ?? '').toLowerCase() === String(val).toLowerCase()
                || String(row?.[key] ?? '').toLowerCase().includes(String(val).toLowerCase())
        }),
    )
}
