import { ensureSeed, nextSerial, saveJson } from './storage'

export const CLOSURE_KEY = 'schoolerp-entry-closure-rules-v1'
export const REENTRY_KEY = 'schoolerp-reentry-requests-v1'
export const APPROVER_KEY = 'schoolerp-department-approvers-v1'

/** Empty defaults — closure rules / approvers come from API or admin create. */
export const CLOSURE_SEED = []
export const APPROVER_SEED = []

export function getClosureRules() {
    const stored = ensureSeed(CLOSURE_KEY, CLOSURE_SEED)
    const ids = new Set(stored.map((rule) => rule.id))
    const missing = CLOSURE_SEED.filter((rule) => !ids.has(rule.id))
    if (!missing.length) return stored
    const next = [...stored, ...missing]
    saveJson(CLOSURE_KEY, next)
    return next
}

export function getApprovers() {
    return ensureSeed(APPROVER_KEY, APPROVER_SEED)
}

export function getReentryRequests() {
    return ensureSeed(REENTRY_KEY, [])
}

export function entryBlocked(moduleName, actor) {
    return isEntryClosed(moduleName) && !hasUnlock(moduleName, actor)
}

export function isEntryClosed(moduleName) {
    const today = new Date().toISOString().slice(0, 10)
    return getClosureRules().some((rule) => rule.module === moduleName && rule.status === 'Closed' && rule.closureDate <= today)
}

export function hasUnlock(moduleName, actor) {
    return getReentryRequests().some((item) => item.module === moduleName && item.requestedBy === actor && item.status === 'Approved')
}

export function requestReentry({ module, record, reason, requestedBy }) {
    const items = getReentryRequests()
    const entry = {
        id: nextSerial('RE-2026-', items, 'id'),
        module,
        record,
        reason,
        requestedBy,
        requestedAt: new Date().toISOString(),
        approvedBy: '',
        approvedAt: '',
        status: 'Pending',
    }
    saveJson(REENTRY_KEY, [entry, ...items])
    return entry
}

export function decideReentry(id, approved, approver) {
    const next = getReentryRequests().map((item) => (
        item.id === id
            ? { ...item, status: approved ? 'Approved' : 'Rejected', approvedBy: approver, approvedAt: new Date().toISOString() }
            : item
    ))
    saveJson(REENTRY_KEY, next)
    return next
}
