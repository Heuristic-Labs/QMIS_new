import { ensureCampusSeed, saveCampusJson, hydrateCampusKey, usesCampusApiForKey } from '../../../services/campusJsonStore'

export const ASSET_CATEGORIES = [
    'Laptop',
    'Desktop',
    'Printer',
    'Projector',
    'Network Device',
    'Software',
    'Server',
    'Mobile Device',
    'Accessories',
    'Others',
]

export const BRAND_OPTIONS = [
    'Dell',
    'HP',
    'Lenovo',
    'Cisco',
    'Apple',
    'Microsoft',
    'Epson',
    'Samsung',
]

export const STATUS_OPTIONS = ['Active', 'Available', 'Assigned', 'Damaged', 'Under Repair', 'Retired']
export const ADD_ASSET_STATUSES = ['Active', 'Available', 'Assigned']
const ASSET_KEY = 'school-erp-it-assets-v1'
const SERVICE_KEY = 'school-erp-it-asset-service-v1'
const TRANSFER_KEY = 'school-erp-it-asset-transfers-v1'

/** Empty default — assets come from API / user create. */
export const ASSETS = []

export const statusBadgeColor = {
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    Available: 'bg-[#2196F333] text-[#2196F3]',
    Assigned: 'bg-[#515DEF33] text-[#515DEF]',
    Damaged: 'bg-[#FF572233] text-[#FF5722]',
    'Under Repair': 'bg-[#FF980033] text-[#FF9800]',
    Retired: 'bg-[#9E9E9E33] text-[#616161]',
}

const readList = (key, seed) => ensureCampusSeed(key, seed)

const SERVICE_SEED = []
const TRANSFER_SEED = []

export const getAssets = () => readList(ASSET_KEY, ASSETS)
export const saveAssets = (rows) => saveCampusJson(ASSET_KEY, rows)
export function hydrateAssetsFromApi() {
    if (!usesCampusApiForKey(ASSET_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(ASSET_KEY, ASSETS)
}
export const getAssetById = (id) => getAssets().find((entry) => entry.assetId === id) ?? null

const nextImportedId = (index) => `AST-IMP-${Date.now()}-${index}`

export function normalizeImportedAsset(row, index = 0) {
    const category = ASSET_CATEGORIES.includes(row.category) ? row.category : (row.category || 'Others')
    const status = STATUS_OPTIONS.includes(row.status) ? row.status : 'Active'
    const assetId = String(row.assetId || '').trim() || nextImportedId(index)
    return {
        id: assetId,
        assetId,
        assetName: String(row.assetName || '').trim(),
        category,
        brand: String(row.brand || '').trim() || 'Imported',
        model: String(row.model || '').trim(),
        serialNumber: String(row.serialNumber || '').trim(),
        assetTagNumber: String(row.assetTagNumber || row.assetTag || '').trim(),
        purchaseDate: String(row.purchaseDate || '').trim(),
        warrantyExpiry: String(row.warrantyExpiry || row.warrantyEndDate || '').trim(),
        status,
        department: String(row.department || '').trim(),
        custodian: String(row.custodian || '').trim(),
        vendorName: String(row.vendorName || '').trim(),
        purchaseCost: String(row.purchaseCost || '').trim(),
        invoiceNumber: String(row.invoiceNumber || '').trim(),
        warrantyStartDate: String(row.warrantyStartDate || row.purchaseDate || '').trim(),
        warrantyEndDate: String(row.warrantyEndDate || row.warrantyExpiry || '').trim(),
        quantity: Number(row.quantity) || 1,
    }
}

export const addAsset = async (asset) => {
    await hydrateAssetsFromApi()
    const rows = getAssets().filter((item) => item.assetName !== asset.assetName)
    const record = { ...asset, id: asset.assetId || `AST-${Date.now()}`, assetId: asset.assetId || `AST-${Date.now()}` }
    record.assetId = record.id
    await saveAssets([record, ...rows])
    return record
}

export async function importAssets(incoming) {
    await hydrateAssetsFromApi()
    const existing = getAssets()
    const seen = new Set(existing.flatMap((item) => [item.assetId, item.serialNumber].filter(Boolean)))
    const records = (incoming || [])
        .map((row, index) => normalizeImportedAsset(row, index))
        .filter((record) => record.assetName)
        .filter((record) => {
            if (seen.has(record.assetId) || (record.serialNumber && seen.has(record.serialNumber))) return false
            seen.add(record.assetId)
            if (record.serialNumber) seen.add(record.serialNumber)
            return true
        })
    if (records.length) await saveAssets([...records, ...existing])
    return records
}

export const updateAsset = (assetId, patch) => {
    const rows = getAssets().map((item) => item.assetId === assetId ? { ...item, ...patch } : item)
    saveAssets(rows)
    return rows.find((item) => item.assetId === assetId)
}

export const getServiceHistory = (assetId) => readList(SERVICE_KEY, SERVICE_SEED)
    .filter((item) => item.assetId === assetId)
    .sort((a, b) => String(b.serviceDate).localeCompare(String(a.serviceDate)))

export const addServiceRecord = (record) => {
    const rows = readList(SERVICE_KEY, SERVICE_SEED)
    const next = { ...record, id: `SRV-${Date.now()}`, createdAt: new Date().toISOString().slice(0, 10) }
    saveCampusJson(SERVICE_KEY, [next, ...rows])
    return next
}

export const getTransfers = (assetId) => readList(TRANSFER_KEY, TRANSFER_SEED)
    .filter((item) => item.assetId === assetId)

export const transferAsset = (asset, payload) => {
    const history = readList(TRANSFER_KEY, TRANSFER_SEED)
    const entry = {
        id: `TRF-${Date.now()}`,
        assetId: asset.assetId,
        fromDepartment: asset.department || '',
        fromCustodian: asset.custodian || '',
        toDepartment: payload.toDepartment,
        toCustodian: payload.toCustodian,
        transferDate: payload.transferDate,
        reason: payload.reason,
        remarks: payload.remarks,
        transferredBy: 'IT Support',
        status: 'Completed',
    }
    saveCampusJson(TRANSFER_KEY, [entry, ...history])
    return updateAsset(asset.assetId, { department: payload.toDepartment, custodian: payload.custodian, status: 'Assigned' })
}
