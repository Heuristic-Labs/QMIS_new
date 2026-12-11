import {
    createFrontOfficeItem,
    deleteFrontOfficeItem,
    frontOfficeApiOn,
    hydrateFrontOfficeCollection,
    peekFrontOfficeCollection,
    updateFrontOfficeItem,
} from '../frontOfficeStore'

const STORAGE_KEY = 'material-gate-pass-front-office'
const MGP_COUNTER_KEY = 'material-gate-pass-mgp-counter'
const COLLECTION = 'material-gate-passes'
export const MGP_UPDATED_EVENT = 'schoolerp-material-gate-passes-updated'

export const APPROVAL_ROLES = [
    { key: 'storeKeeper', label: 'Store Keeper', useRoleSelect: true },
    { key: 'security', label: 'Security', useRoleSelect: true },
    { key: 'takenBy', label: 'Taken By', useRoleSelect: false },
    { key: 'principal', label: 'Principal', useRoleSelect: true },
    { key: 'authorizedSignatory', label: 'Authorized Signatory', useRoleSelect: true },
]

export const APPROVAL_ROLE_PERSONS = []

export const getPersonNameByRole = (role) =>
    APPROVAL_ROLE_PERSONS.find((item) => item.role === role)?.name ?? ''

export const STATUS_OPTIONS = ['Pending', 'Approved', 'Partially Approved']

export const PASS_TYPE_OPTIONS = ['Returnable', 'Non-Returnable']

export const getPassTypeTitle = (passType = 'Non-Returnable') =>
    `Material Gate Pass (${passType})`

export const statusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
    'Partially Approved': 'bg-[#2196F333] text-[#2196F3]',
}

export const createEmptyMaterialRow = () => ({
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    quantity: 1,
    destination: '',
    remarks: '',
})

export const createDefaultApprovals = () =>
    APPROVAL_ROLES.reduce((acc, role) => {
        acc[role.key] = role.useRoleSelect
            ? { role: '', name: '' }
            : { name: '' }
        return acc
    }, {})

const normalizeApprovalEntry = (key, approval = {}) => {
    const roleConfig = APPROVAL_ROLES.find((role) => role.key === key)
    if (!roleConfig) return approval

    if (roleConfig.useRoleSelect) {
        const role = approval.role ?? ''
        return {
            role,
            name: approval.name || getPersonNameByRole(role) || '',
        }
    }

    return { name: approval.name ?? '' }
}

export const normalizeApprovals = (approvals = {}) =>
    APPROVAL_ROLES.reduce((acc, { key }) => {
        acc[key] = normalizeApprovalEntry(key, approvals[key])
        return acc
    }, {})

export const calculateTotalItems = (materials = []) =>
    materials.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

export const deriveOverallStatus = (approvals = {}) => {
    const normalized = normalizeApprovals(approvals)
    const filledCount = APPROVAL_ROLES.filter(({ key }) => normalized[key]?.name?.trim()).length
    if (filledCount === APPROVAL_ROLES.length) return 'Approved'
    if (filledCount > 0) return 'Partially Approved'
    return 'Pending'
}

export const formatDisplayTime = (time, timePeriod) => {
    if (!time) return '—'
    return timePeriod ? `${time} ${timePeriod}` : time
}

const parsePassNumber = (value) => {
    const numeric = Number(String(value ?? '').replace(/\D/g, ''))
    return Number.isNaN(numeric) ? 0 : numeric
}

const formatPassNumber = (num) => String(num).padStart(4, '0')

const emitUpdated = () => {
    try {
        window.dispatchEvent(new CustomEvent(MGP_UPDATED_EVENT))
    } catch {
        /* ignore */
    }
}

const purgeBrowserCopies = () => {
    try {
        localStorage.removeItem(STORAGE_KEY)
        localStorage.removeItem(MGP_COUNTER_KEY)
    } catch {
        /* ignore */
    }
}

const readOfflineRecords = () => {
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (!stored) return []
        const parsed = JSON.parse(stored)
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

const writeOfflineRecords = (records) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

const syncMgpCounter = (records = []) => {
    const maxInRecords = records.reduce(
        (max, record) => Math.max(max, parsePassNumber(record.mgpNo || record.id)),
        0,
    )
    if (frontOfficeApiOn()) return maxInRecords
    const stored = localStorage.getItem(MGP_COUNTER_KEY)
    const counter = stored !== null ? Number(stored) || 0 : maxInRecords
    const nextCounter = Math.max(counter, maxInRecords)
    localStorage.setItem(MGP_COUNTER_KEY, String(nextCounter))
    return nextCounter
}

const mgpNoFromId = (id) => {
    const raw = String(id || '').trim()
    if (!raw) return ''
    const stripped = raw.replace(/^MGP-?/i, '')
    return stripped || raw
}

export const hydrateRecord = (record = {}) => {
    const id = String(record.id || record.gatePassId || '').trim()
    const approvals = normalizeApprovals(record.approvals)
    const materials = Array.isArray(record.materials) ? record.materials : []
    return {
        ...record,
        id,
        gatePassId: String(record.gatePassId || id).trim() || id,
        mgpNo: String(record.mgpNo || mgpNoFromId(id)).trim() || mgpNoFromId(id),
        passType: String(record.passType || 'Non-Returnable').trim() || 'Non-Returnable',
        date: String(record.date || '').trim(),
        time: String(record.time || '').trim(),
        timePeriod: String(record.timePeriod || '').trim(),
        driverName: String(record.driverName || '').trim(),
        vehicleNo: String(record.vehicleNo || '').trim(),
        materials,
        approvals,
        totalItems: calculateTotalItems(materials),
        status: record.status ?? deriveOverallStatus(approvals),
        createdBy: String(record.createdBy || '').trim() || 'Front Office',
        createdAt: String(record.createdAt || '').trim(),
    }
}

export const hydrateMaterialGatePassesFromApi = async () => {
    if (!frontOfficeApiOn()) return getMaterialGatePasses()
    const rows = await hydrateFrontOfficeCollection(COLLECTION)
    purgeBrowserCopies()
    const normalized = (Array.isArray(rows) ? rows : []).map(hydrateRecord)
    emitUpdated()
    return normalized
}

export const getMaterialGatePasses = () => {
    if (frontOfficeApiOn()) {
        return peekFrontOfficeCollection(COLLECTION).map(hydrateRecord)
    }
    const records = readOfflineRecords().map(hydrateRecord)
    syncMgpCounter(records)
    return records
}

export const saveMaterialGatePasses = (records) => {
    if (frontOfficeApiOn()) return
    writeOfflineRecords(Array.isArray(records) ? records : [])
    emitUpdated()
}

export const getMaterialGatePassById = (id) => {
    const key = String(id || '').trim()
    if (!key) return null
    return (
        getMaterialGatePasses().find(
            (record) => record.id === key || record.mgpNo === key || record.gatePassId === key,
        ) ?? null
    )
}

export const generateMgpNo = () => {
    const records = getMaterialGatePasses()
    const current = syncMgpCounter(records)
    const next = current + 1
    if (!frontOfficeApiOn()) {
        localStorage.setItem(MGP_COUNTER_KEY, String(next))
    }
    return formatPassNumber(next)
}

export const getNextMgpPreview = () => {
    const records = getMaterialGatePasses()
    const current = syncMgpCounter(records)
    return formatPassNumber(current + 1)
}

const buildPayload = (payload, existing = null) => {
    const materials = Array.isArray(payload.materials) ? payload.materials : []
    const approvals = normalizeApprovals(payload.approvals ?? existing?.approvals)
    const status = deriveOverallStatus(approvals)
    return {
        passType: String(payload.passType || existing?.passType || 'Non-Returnable').trim() || 'Non-Returnable',
        date: String(payload.date || existing?.date || '').trim(),
        time: String(payload.time || existing?.time || '').trim(),
        timePeriod: String(payload.timePeriod || existing?.timePeriod || '').trim(),
        driverName: String(payload.driverName || existing?.driverName || '').trim(),
        vehicleNo: String(payload.vehicleNo || existing?.vehicleNo || '').trim(),
        materials,
        approvals,
        status: payload.status || status,
        createdBy: String(payload.createdBy || existing?.createdBy || 'Front Office').trim() || 'Front Office',
        totalItems: calculateTotalItems(materials),
    }
}

export const addMaterialGatePass = async (payload) => {
    const mgpNo = String(payload.mgpNo || '').trim() || generateMgpNo()
    const body = { ...buildPayload(payload), mgpNo }

    if (frontOfficeApiOn()) {
        const row = await createFrontOfficeItem(COLLECTION, body)
        emitUpdated()
        return hydrateRecord({ ...row, mgpNo: row.mgpNo || mgpNo || mgpNoFromId(row.id) })
    }

    const record = hydrateRecord({
        id: `MGP-${mgpNo}`,
        ...body,
        createdAt: new Date().toLocaleString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
        }).replace(',', ''),
    })
    writeOfflineRecords([record, ...readOfflineRecords()])
    emitUpdated()
    return record
}

export const updateMaterialGatePass = async (id, payload) => {
    const existing = getMaterialGatePassById(id)
    if (!existing) return null
    const body = buildPayload(payload, existing)

    if (frontOfficeApiOn()) {
        const row = await updateFrontOfficeItem(COLLECTION, existing.id, {
            ...body,
            id: existing.id,
            mgpNo: existing.mgpNo || mgpNoFromId(existing.id),
            gatePassId: existing.id,
        })
        emitUpdated()
        return hydrateRecord(row)
    }

    const records = readOfflineRecords().map(hydrateRecord)
    const index = records.findIndex((record) => record.id === existing.id)
    if (index < 0) return null
    const updated = hydrateRecord({
        ...records[index],
        ...body,
        id: records[index].id,
        mgpNo: records[index].mgpNo,
    })
    records[index] = updated
    writeOfflineRecords(records)
    emitUpdated()
    return updated
}

export const deleteMaterialGatePass = async (id) => {
    const existing = getMaterialGatePassById(id)
    if (!existing) return { success: false, message: 'Material gate pass not found.' }

    if (frontOfficeApiOn()) {
        await deleteFrontOfficeItem(COLLECTION, existing.id)
        emitUpdated()
        return { success: true }
    }

    writeOfflineRecords(readOfflineRecords().filter((record) => record.id !== existing.id))
    emitUpdated()
    return { success: true }
}
