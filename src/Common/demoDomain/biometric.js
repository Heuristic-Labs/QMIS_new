import { ensureSeed, saveJson } from './storage'
import {
    ensureCampusSeed,
    hydrateCampusKey,
    loadCampusJson,
    persistCampusJson,
    usesCampusApiForKey,
} from '../../services/campusJsonStore'
import { logActivity } from './activityLog'

export const BIOMETRIC_KEY = 'schoolerp-biometric-attendance-v1'

/** Empty by default — never invent Aarav/Diya/Priya demo punches. */
const seed = []

function deriveHalfStatus(checkIn, checkOut) {
    if (checkIn && checkOut) return 'Checked Out'
    if (checkIn) return 'Checked In'
    return 'Absent'
}

function deriveDayStatus(morningStatus, afternoonStatus) {
    const morningPresent = morningStatus === 'Checked In' || morningStatus === 'Checked Out'
    const afternoonPresent = afternoonStatus === 'Checked In' || afternoonStatus === 'Checked Out'
    if (morningPresent && afternoonPresent) return 'Present'
    if (!morningPresent && !afternoonPresent) return 'Absent'
    return 'Half Day'
}

function normalizeRow(row) {
    const morningCheckIn = row.morningCheckIn || row.punchTime || ''
    const morningCheckOut = row.morningCheckOut || ''
    const afternoonCheckIn = row.afternoonCheckIn || ''
    const afternoonCheckOut = row.afternoonCheckOut || ''
    const morningStatus = row.morningStatus || deriveHalfStatus(morningCheckIn, morningCheckOut)
    const afternoonStatus = row.afternoonStatus || deriveHalfStatus(afternoonCheckIn, afternoonCheckOut)
    const dayStatus = row.dayStatus || deriveDayStatus(morningStatus, afternoonStatus)
    return {
        ...row,
        morningCheckIn,
        morningCheckOut,
        afternoonCheckIn,
        afternoonCheckOut,
        morningStatus,
        afternoonStatus,
        dayStatus,
        biometricStatus: row.biometricStatus || dayStatus,
        finalStatus: row.finalStatus || dayStatus,
        punchTime: morningCheckIn || row.punchTime || '',
    }
}

export function getBiometricRows() {
    if (usesCampusApiForKey(BIOMETRIC_KEY)) {
        const rows = loadCampusJson(BIOMETRIC_KEY, []) || ensureCampusSeed(BIOMETRIC_KEY, [])
        return (Array.isArray(rows) ? rows : []).map(normalizeRow)
    }
    return ensureSeed(BIOMETRIC_KEY, seed).map(normalizeRow)
}

export async function hydrateBiometricFromApi() {
    if (!usesCampusApiForKey(BIOMETRIC_KEY)) return false
    return hydrateCampusKey(BIOMETRIC_KEY, [])
}

async function persistRows() {
    if (usesCampusApiForKey(BIOMETRIC_KEY)) {
        const ok = await hydrateBiometricFromApi()
        if (!ok) return { rows: getBiometricRows(), loaded: false }
    }
    return { rows: getBiometricRows(), loaded: true }
}

async function saveRows(rows) {
    if (usesCampusApiForKey(BIOMETRIC_KEY)) return persistCampusJson(BIOMETRIC_KEY, rows)
    return { success: Boolean(saveJson(BIOMETRIC_KEY, rows)), api: false }
}

export async function syncBiometricDemo() {
    const { rows, loaded } = await persistRows()
    if (!loaded) return { success: false, rows, message: 'Could not load biometric records from the server.' }
    if (!rows.length) {
        return { success: false, rows, message: 'No biometric punches to sync yet. The attendance device import is not connected.' }
    }
    const now = new Date().toISOString()
    const next = rows.map((row) => {
        const normalized = normalizeRow(row)
        return {
            ...normalized,
            source: 'ESSL',
            lastSync: now,
            biometricStatus: normalized.dayStatus || normalized.biometricStatus || 'Present',
            finalStatus: normalized.finalStatus || normalized.dayStatus || 'Present',
        }
    })
    const saved = await saveRows(next)
    if (!saved.success) return { success: false, rows, message: saved.message || 'Could not save the biometric sync.' }
    logActivity({ action: 'UPDATE', module: 'ESSL Sync', details: 'Dual-session biometric punches refreshed' })
    return { success: true, rows: next }
}

export async function overrideAttendance(id, status, actor, reason) {
    const { rows, loaded } = await persistRows()
    if (!loaded) return { success: false, rows, message: 'Could not load biometric records from the server.' }
    const next = rows.map((row) => (
        row.id === id
            ? {
                ...normalizeRow(row),
                finalStatus: status,
                dayStatus: status,
                biometricStatus: status,
                changedBy: actor,
                changedAt: new Date().toISOString(),
                reason,
            }
            : normalizeRow(row)
    ))
    const saved = await saveRows(next)
    if (!saved.success) return { success: false, rows, message: saved.message || 'Could not save override.' }
    return { success: true, rows: next }
}
