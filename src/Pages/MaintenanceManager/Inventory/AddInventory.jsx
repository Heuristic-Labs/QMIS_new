import OperationsInventoryWorkspace from '../../../Common/operations/OperationsInventoryWorkspace'
import { hydrateCampusKey, loadCampusJson, persistCampusJson } from '../../../services/campusJsonStore'
import { CATEGORIES, UNITS } from './inventoryData'
import { MAINT_INVENTORY_KEY } from '../maintenanceOpsData'

const AddInventory = () => (
    <OperationsInventoryWorkspace
        title='Add Maintenance Spare / Equipment'
        description='Register a new electrical, plumbing, civil, or HVAC spare with opening stock, reorder threshold, and supplier contact details.'
        backPath='/maintenance-manager/inventory'
        categories={CATEGORIES}
        units={UNITS}
        itemLabel='Spare Part'
        storageKey='erp:maintenance:inventory-draft'
        onCreate={async (item) => {
            await hydrateCampusKey(MAINT_INVENTORY_KEY)
            const current = loadCampusJson(MAINT_INVENTORY_KEY, [])
            const list = Array.isArray(current) ? current : []
            const id = `MINV-2026-${Date.now().toString().slice(-6)}`
            const row = {
                id,
                item: item.name,
                category: item.category,
                unit: item.unit,
                quantity: Number(item.quantity) || 0,
                minStock: Number(item.reorderLevel) || 0,
                location: '',
                returnable: 'No',
                status: 'Available',
                remarks: item.description || '',
            }
            const result = await persistCampusJson(MAINT_INVENTORY_KEY, [row, ...list.filter((entry) => entry.id !== id)])
            if (result?.success === false) throw new Error(result.message || 'Could not save the spare.')
        }}
    />
)

export default AddInventory

