/**
 * One-time purge of obsolete browser demo keys.
 * Preserves auth tokens, user preferences, and campus API-hydrated collections
 * that users may have edited (only clears known fabricated seed keys when the
 * purge version has not yet run).
 */

const PURGE_FLAG = 'qmis-demo-storage-purge-v2'

/** Keys that historically held fabricated seed rows and must not reappear after empty seeds. */
export const OBSOLETE_DEMO_STORAGE_KEYS = [
    'schoolerp-security-registers-v1',
    'schoolerp-security-vendors-v1',
    'schoolerp-security-handover-v1',
    'schoolerp-security-visitors-v1',
    'schoolerp-security-incidents-v1',
    'schoolerp-audit-components-v1',
    'schoolerp-audit-shared-deviations-v1',
    'schoolerp-audit-rework-v1',
    'schoolerp-entry-closure-rules-v1',
    'schoolerp-department-approvers-v1',
    'schoolerp-jd-meetings-v1',
    'schoolerp-transport-building-maintenance-v1',
    'schoolerp-transport-budget-requests-v1',
    'school-erp-it-assets-v1',
    'school-erp-it-asset-service-v1',
    'school-erp-it-asset-transfers-v1',
    'school-erp-maintenance-inventory-v1',
    'schoolerp-it-requests-v1',
    'schoolerp-canteen-requests-v1',
    'schoolerp-hk-requests-v1',
    'schoolerp-stationery-requests-v1',
    'pro_erp_handovers',
    'pro_daily_updates',
    'fileroom_disposals',
    'fileroom_activities',
    'fileroom_access_requests',
]

const AUTH_KEY_PREFIXES = [
    'qmis-auth',
    'qmis_auth',
    'access_token',
    'refresh_token',
    'Authorization',
]

function isAuthOrPreferenceKey(key) {
    const k = String(key || '')
    if (AUTH_KEY_PREFIXES.some((p) => k.includes(p))) return true
    if (k.startsWith('qmis-pref') || k.startsWith('schoolerp-ui-')) return true
    return false
}

function clearKey(storage, key) {
    try {
        storage.removeItem(key)
    } catch {
        /* ignore */
    }
}

/**
 * Remove obsolete demo keys once per browser profile.
 * Safe to call on every app boot; no-ops after the purge flag is set.
 */
export function purgeObsoleteDemoStorage({ force = false } = {}) {
    if (typeof window === 'undefined' || !window.localStorage) return { cleared: [] }
    try {
        if (!force && window.localStorage.getItem(PURGE_FLAG) === '1') {
            return { cleared: [], skipped: true }
        }
    } catch {
        return { cleared: [] }
    }

    const cleared = []
    const storages = [window.localStorage, window.sessionStorage].filter(Boolean)

    for (const storage of storages) {
        for (const key of OBSOLETE_DEMO_STORAGE_KEYS) {
            if (isAuthOrPreferenceKey(key)) continue
            if (storage.getItem(key) != null) {
                clearKey(storage, key)
                cleared.push(key)
            }
        }
        // Also clear campus-scoped variants: `${campusId}::${key}`
        const toRemove = []
        try {
            for (let i = 0; i < storage.length; i += 1) {
                const k = storage.key(i)
                if (!k || isAuthOrPreferenceKey(k)) continue
                if (OBSOLETE_DEMO_STORAGE_KEYS.some((base) => k === base || k.endsWith(`::${base}`) || k.includes(`:${base}`))) {
                    toRemove.push(k)
                }
            }
        } catch {
            /* ignore */
        }
        toRemove.forEach((k) => {
            clearKey(storage, k)
            if (!cleared.includes(k)) cleared.push(k)
        })
    }

    try {
        window.localStorage.setItem(PURGE_FLAG, '1')
    } catch {
        /* ignore */
    }
    return { cleared }
}
