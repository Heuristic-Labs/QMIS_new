import { ensureSeed, saveJson } from './storage'
import { logActivity } from './activityLog'

export const BOOK_FEE_KEY = 'schoolerp-book-fee-breakup-v1'
export const BUDGET_KEY = 'schoolerp-finance-budget-v1'
export const WHATSAPP_KEY = 'schoolerp-finance-whatsapp-log-v1'
export const FEE_PROJECTION_KEY = 'schoolerp-fee-projection-v1'
export const FUEL_KEY = 'schoolerp-transport-fuel-v1'
export const NOTIFY_KEY = 'schoolerp-due-notifications-v1'

export const BOOK_FEE_SEED = []
export const BUDGET_SEED = []

export function bookFeeRows() {
    return ensureSeed(BOOK_FEE_KEY, []).map((row) => ({
        ...row,
        total: Number(row.quantity) * Number(row.unitCost),
    }))
}

export function budgetRows() {
    return ensureSeed(BUDGET_KEY, []).map((row) => {
        const variance = row.budget - row.actual
        const variancePct = row.budget ? (variance / row.budget) * 100 : 0
        const utilization = row.budget ? (row.actual / row.budget) * 100 : 0
        return { ...row, variance, variancePct, utilization, balance: variance }
    })
}

export function projectFee(currentFee, increasePct) {
    const current = Number(currentFee) || 0
    const increase = Number(increasePct) || 0
    return current + current * (increase / 100)
}

export function saveFeeProjection(payload) {
    saveJson(FEE_PROJECTION_KEY, payload)
    logActivity({ action: 'UPDATE', module: 'Fee Projection', details: `Increase ${payload.increasePct}%` })
}

export function getFeeProjection() {
    const empty = { academicYear: '', increasePct: 0, applied: false, currentFee: 0 }
    try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(FEE_PROJECTION_KEY) : null
        if (!raw) return empty
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch {
        /* ignore */
    }
    return empty
}

export function logWhatsAppDelivery(receiptId) {
    const logs = ensureSeed(WHATSAPP_KEY, [])
    const entry = {
        id: `WA-${Date.now()}`,
        receiptId,
        status: 'QUEUED',
        channel: 'WhatsApp',
        at: new Date().toISOString(),
        note: 'Queued locally. No WhatsApp API was called.',
    }
    saveJson(WHATSAPP_KEY, [entry, ...logs])
    logActivity({ action: 'UPDATE', module: 'WhatsApp Receipt', recordId: receiptId, details: 'QUEUED' })
    return entry
}

export function getFuelEntries() {
    return ensureSeed(FUEL_KEY, [])
}

export function addFuelEntry(entry) {
    const items = getFuelEntries()
    const amount = Number(entry.quantity) * Number(entry.rate)
    const record = { ...entry, id: `FUEL-${Date.now()}`, amount, date: entry.date || new Date().toISOString().slice(0, 10) }
    saveJson(FUEL_KEY, [record, ...items])
    logActivity({ action: 'CREATE', module: 'Fuel Management', recordId: record.id, details: record.type })
    return record
}

export function scanDueNotifications() {
    return ensureSeed(NOTIFY_KEY, [])
}
