import {
    createFrontOfficeItem,
    deleteFrontOfficeItem,
    frontOfficeApiOn,
    hydrateFrontOfficeCollection,
    peekFrontOfficeCollection,
    updateFrontOfficeItem,
} from '../frontOfficeStore'

const STORAGE_KEY = 'goods-received-pass-front-office'
const GR_COUNTER_KEY = 'goods-received-pass-gr-counter'
const COLLECTION = 'goods-received-passes'
export const GRP_UPDATED_EVENT = 'schoolerp-goods-received-passes-updated'

export const PAYMENT_TYPES = ['CASH', 'CREDIT']

export const SIGNATORY_ROLES = [
    { key: 'storeKeeper', label: 'Store Keeper', useRoleSelect: true },
    { key: 'checkedBy', label: 'Checked By', useRoleSelect: false },
    { key: 'authorizedSignatory', label: 'Authorised Signatory', useRoleSelect: true },
]

export const SIGNATORY_ROLE_PERSONS = []

export const getPersonNameByRole = (role) =>
    SIGNATORY_ROLE_PERSONS.find((item) => item.role === role)?.name ?? ''

export const STATUS_OPTIONS = ['Pending', 'Approved', 'Partially Approved']

export const statusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
    'Partially Approved': 'bg-[#2196F333] text-[#2196F3]',
}

export const createEmptyGoodsRow = () => ({
    id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    description: '',
    quantity: 1,
    remarks: '',
    lpNo: '',
})

export const createDefaultSignatories = () =>
    SIGNATORY_ROLES.reduce((acc, role) => {
        acc[role.key] = role.useRoleSelect ? { role: '', name: '' } : { name: '' }
        return acc
    }, {})

const normalizeSignatoryEntry = (key, signatory = {}) => {
    const roleConfig = SIGNATORY_ROLES.find((role) => role.key === key)
    if (!roleConfig) return signatory

    if (roleConfig.useRoleSelect) {
        const role = signatory.role ?? ''
        return {
            role,
            name: signatory.name || getPersonNameByRole(role) || '',
        }
    }

    return { name: signatory.name ?? '' }
}

export const normalizeSignatories = (signatories = {}) =>
    SIGNATORY_ROLES.reduce((acc, { key }) => {
        acc[key] = normalizeSignatoryEntry(key, signatories[key])
        return acc
    }, {})

export const calculateTotalItems = (materials = []) =>
    materials.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

export const deriveOverallStatus = (signatories = {}) => {
    const normalized = normalizeSignatories(signatories)
    const filledCount = SIGNATORY_ROLES.filter(({ key }) => normalized[key]?.name?.trim()).length
    if (filledCount === SIGNATORY_ROLES.length) return 'Approved'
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
        window.dispatchEvent(new CustomEvent(GRP_UPDATED_EVENT))
    } catch {
        /* ignore */
    }
}

const purgeBrowserCopies = () => {
    try {
        localStorage.removeItem(STORAGE_KEY)
        localStorage.removeItem(GR_COUNTER_KEY)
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

const syncGrCounter = (records = []) => {
    const maxInRecords = records.reduce(
        (max, record) => Math.max(max, parsePassNumber(record.grNo || record.id)),
        0,
    )
    if (frontOfficeApiOn()) return maxInRecords
    const stored = localStorage.getItem(GR_COUNTER_KEY)
    const counter = stored !== null ? Number(stored) || 0 : maxInRecords
    const nextCounter = Math.max(counter, maxInRecords)
    localStorage.setItem(GR_COUNTER_KEY, String(nextCounter))
    return nextCounter
}

const grNoFromId = (id) => {
    const raw = String(id || '').trim()
    if (!raw) return ''
    const stripped = raw.replace(/^GRP-?/i, '')
    return stripped || raw
}

export const hydrateRecord = (record = {}) => {
    const id = String(record.id || record.gatePassId || '').trim()
    const signatories = normalizeSignatories(record.signatories)
    const materials = Array.isArray(record.materials) ? record.materials : []
    return {
        ...record,
        id,
        gatePassId: String(record.gatePassId || id).trim() || id,
        grNo: String(record.grNo || grNoFromId(id)).trim() || grNoFromId(id),
        paymentType: String(record.paymentType || 'CASH').trim() || 'CASH',
        date: String(record.date || '').trim(),
        time: String(record.time || '').trim(),
        timePeriod: String(record.timePeriod || '').trim(),
        supplierName: String(record.supplierName || '').trim(),
        billNo: String(record.billNo || '').trim(),
        billDate: String(record.billDate || '').trim(),
        materials,
        signatories,
        totalItems: calculateTotalItems(materials),
        status: record.status ?? deriveOverallStatus(signatories),
        createdBy: String(record.createdBy || '').trim() || 'Front Office',
        createdAt: String(record.createdAt || '').trim(),
    }
}

export const hydrateGoodsReceivedPassesFromApi = async () => {
    if (!frontOfficeApiOn()) return getGoodsReceivedPasses()
    const rows = await hydrateFrontOfficeCollection(COLLECTION)
    purgeBrowserCopies()
    const normalized = (Array.isArray(rows) ? rows : []).map(hydrateRecord)
    emitUpdated()
    return normalized
}

export const getGoodsReceivedPasses = () => {
    if (frontOfficeApiOn()) {
        return peekFrontOfficeCollection(COLLECTION).map(hydrateRecord)
    }
    const records = readOfflineRecords().map(hydrateRecord)
    syncGrCounter(records)
    return records
}

export const saveGoodsReceivedPasses = (records) => {
    if (frontOfficeApiOn()) {
        // Server is SoT — callers must use create/update/delete helpers.
        return
    }
    writeOfflineRecords(Array.isArray(records) ? records : [])
    emitUpdated()
}

export const getGoodsReceivedPassById = (id) => {
    const key = String(id || '').trim()
    if (!key) return null
    return (
        getGoodsReceivedPasses().find(
            (record) => record.id === key || record.grNo === key || record.gatePassId === key,
        ) ?? null
    )
}

export const generateGrNo = () => {
    const records = getGoodsReceivedPasses()
    const current = syncGrCounter(records)
    const next = current + 1
    if (!frontOfficeApiOn()) {
        localStorage.setItem(GR_COUNTER_KEY, String(next))
    }
    return formatPassNumber(next)
}

export const getNextGrPreview = () => {
    const records = getGoodsReceivedPasses()
    const current = syncGrCounter(records)
    return formatPassNumber(current + 1)
}

const buildPayload = (payload, existing = null) => {
    const materials = Array.isArray(payload.materials) ? payload.materials : []
    const signatories = normalizeSignatories(payload.signatories ?? existing?.signatories)
    const status = deriveOverallStatus(signatories)
    return {
        paymentType: String(payload.paymentType || existing?.paymentType || 'CASH').trim() || 'CASH',
        date: String(payload.date || existing?.date || '').trim(),
        time: String(payload.time || existing?.time || '').trim(),
        timePeriod: String(payload.timePeriod || existing?.timePeriod || '').trim(),
        supplierName: String(payload.supplierName || existing?.supplierName || '').trim(),
        billNo: String(payload.billNo || existing?.billNo || '').trim(),
        billDate: String(payload.billDate || existing?.billDate || '').trim(),
        materials,
        signatories,
        status: payload.status || status,
        createdBy: String(payload.createdBy || existing?.createdBy || 'Front Office').trim() || 'Front Office',
        totalItems: calculateTotalItems(materials),
    }
}

export const addGoodsReceivedPass = async (payload) => {
    const grNo = String(payload.grNo || '').trim() || generateGrNo()
    const body = { ...buildPayload(payload), grNo }

    if (frontOfficeApiOn()) {
        const row = await createFrontOfficeItem(COLLECTION, body)
        emitUpdated()
        return hydrateRecord({ ...row, grNo: row.grNo || grNo || grNoFromId(row.id) })
    }

    const record = hydrateRecord({
        id: `GRP-${grNo}`,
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

export const updateGoodsReceivedPass = async (id, payload) => {
    const existing = getGoodsReceivedPassById(id)
    if (!existing) return null
    const body = buildPayload(payload, existing)

    if (frontOfficeApiOn()) {
        const row = await updateFrontOfficeItem(COLLECTION, existing.id, {
            ...body,
            id: existing.id,
            grNo: existing.grNo || grNoFromId(existing.id),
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
        grNo: records[index].grNo,
    })
    records[index] = updated
    writeOfflineRecords(records)
    emitUpdated()
    return updated
}

export const deleteGoodsReceivedPass = async (id) => {
    const existing = getGoodsReceivedPassById(id)
    if (!existing) return { success: false, message: 'Goods received pass not found.' }

    if (frontOfficeApiOn()) {
        await deleteFrontOfficeItem(COLLECTION, existing.id)
        emitUpdated()
        return { success: true }
    }

    writeOfflineRecords(readOfflineRecords().filter((record) => record.id !== existing.id))
    emitUpdated()
    return { success: true }
}
