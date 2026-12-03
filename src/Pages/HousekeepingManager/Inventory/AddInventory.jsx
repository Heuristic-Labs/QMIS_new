import OperationsInventoryWorkspace from '../../../Common/operations/OperationsInventoryWorkspace'
import { persistCampusJson } from '../../../services/campusJsonStore'
import { CATEGORIES, getInventoryItems, hydrateInventoryItemsFromApi, INVENTORY_ITEMS_STORAGE_KEY, UNITS } from './inventoryData'

const AddInventory = () => (
    <OperationsInventoryWorkspace
        title='Create housekeeping inventory item'
        description='Prepare a cleaning supply or equipment item with opening stock and supplier context.'
        backPath='/housekeeping-manager/inventory'
        categories={CATEGORIES}
        units={UNITS}
        itemLabel='Product'
        storageKey='erp:housekeeping:inventory-draft'
        onCreate={async (item) => {
            await hydrateInventoryItemsFromApi()
            const current = getInventoryItems()
            const list = Array.isArray(current) ? current : []
            const productId = String(item.code || '').trim() || `HK-PRD-${Date.now().toString().slice(-6)}`
            const row = {
                productId,
                productName: item.name,
                category: item.category,
                supplier: item.supplierName || '',
                unit: item.unit,
                availableQuantity: Number(item.quantity) || 0,
                reorderLevel: Number(item.reorderLevel) || 0,
                lastPurchaseDate: item.purchaseDate || '',
                status: 'Available',
                description: item.description || '',
            }
            const result = await persistCampusJson(INVENTORY_ITEMS_STORAGE_KEY, [
                row,
                ...list.filter((entry) => entry.productId !== productId),
            ])
            if (result?.success === false) throw new Error(result.message || 'Could not save the inventory item.')
        }}
    />
)

export default AddInventory
