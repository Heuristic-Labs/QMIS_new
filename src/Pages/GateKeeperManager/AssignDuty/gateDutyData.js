/**
 * Gate duty SoT — Gate Keeper Manager assigns; Gate Keeper My Duty reads the same collection.
 * API: /api/v1/ops/gate-duty-assignments
 * Fail-closed: never invent rows when campus/ops API auth is on.
 */
import { isApiAuthEnabled } from '../../../services/apiClient'
import {
    getCampusMemory,
    hydrateCampusKey,
    persistCampusJson,
    usesCampusApiForKey,
} from '../../../services/campusJsonStore'

export const GATE_DUTY_ASSIGNMENTS_KEY = 'schoolerp-security-duty-assignments-v1'

const DEMO_DUTIES = [
    {
        id: 'DUT001',
        dutyId: 'DUT001',
        gateKeeperName: 'Ravi Kumar',
        employeeId: 'GK-1001',
        gateLocation: 'Main Gate',
        shift: 'Morning',
        dutyDate: '05-08-2025',
        startTime: '07:00',
        endTime: '13:00',
        assignedBy: 'Gate Keeper Manager',
        status: 'Assigned',
    },
]

const readLocal = () => {
    try {
        if (typeof localStorage === 'undefined') return null
        const raw = localStorage.getItem(GATE_DUTY_ASSIGNMENTS_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) ? parsed : null
    } catch {
        return null
    }
}

const writeLocal = (rows) => {
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(GATE_DUTY_ASSIGNMENTS_KEY, JSON.stringify(rows))
        }
    } catch {
        /* ignore */
    }
}

export function getGateDutyAssignments() {
    if (usesCampusApiForKey(GATE_DUTY_ASSIGNMENTS_KEY)) {
        const mem = getCampusMemory(GATE_DUTY_ASSIGNMENTS_KEY)
        if (mem != null) return mem
        hydrateCampusKey(GATE_DUTY_ASSIGNMENTS_KEY, [])
        return []
    }
    // API auth without ops collection — fail closed (no invented rows)
    if (isApiAuthEnabled()) return []
    const local = readLocal()
    if (local) return local
    return []
}

export function saveGateDutyAssignments(rows) {
    if (usesCampusApiForKey(GATE_DUTY_ASSIGNMENTS_KEY)) {
        return persistCampusJson(GATE_DUTY_ASSIGNMENTS_KEY, rows)
    }
    if (isApiAuthEnabled()) {
        return Promise.resolve({ success: false, api: false, blocked: true })
    }
    writeLocal(rows)
    return Promise.resolve({ success: true, api: false })
}

export function hydrateGateDutyAssignmentsFromApi() {
    if (!usesCampusApiForKey(GATE_DUTY_ASSIGNMENTS_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(GATE_DUTY_ASSIGNMENTS_KEY, [])
}

export async function upsertGateDutyAssignment(payload) {
    const rows = getGateDutyAssignments()
    const id = String(payload.id || payload.dutyId || `DUT-${Date.now()}`).trim()
    const record = {
        ...payload,
        id,
        dutyId: payload.dutyId || id,
        status: payload.status || 'Assigned',
        assignedBy: payload.assignedBy || 'Gate Keeper Manager',
    }
    const idx = rows.findIndex((row) => String(row.id) === id || String(row.dutyId) === id)
    const next = idx >= 0
        ? rows.map((row, i) => (i === idx ? { ...row, ...record } : row))
        : [record, ...rows]
    const result = await saveGateDutyAssignments(next)
    return { ...result, record }
}

/** Duties visible to a signed-in gate keeper (match name or employee id when known). */
export function getMyGateDuties({ gateKeeperName = '', employeeId = '' } = {}) {
    const rows = getGateDutyAssignments()
    const name = String(gateKeeperName || '').trim().toLowerCase()
    const emp = String(employeeId || '').trim().toLowerCase()
    if (!name && !emp) return rows
    return rows.filter((row) => {
        const rowName = String(row.gateKeeperName || '').trim().toLowerCase()
        const rowEmp = String(row.employeeId || '').trim().toLowerCase()
        return (name && rowName === name) || (emp && rowEmp === emp)
    })
}

/** Offline-only seed helper — never called under API auth. */
export function seedDemoDutiesIfOffline() {
    if (isApiAuthEnabled() || usesCampusApiForKey(GATE_DUTY_ASSIGNMENTS_KEY)) return []
    if (readLocal()) return readLocal()
    writeLocal(DEMO_DUTIES)
    return structuredClone(DEMO_DUTIES)
}
