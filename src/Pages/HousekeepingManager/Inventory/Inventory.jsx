import InventoryRegister from '../../../Common/operations/InventoryRegister'
import { useHydratedRows } from '../../../services/useHydratedRows'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import { CATEGORIES, getInventoryItems, hydrateInventoryItemsFromApi, INVENTORY_ITEMS_STORAGE_KEY } from './inventoryData'

const columns = [
    { key: 'productId', label: 'Product ID', required: true },
    { key: 'productName', label: 'Product', required: true },
    { key: 'category', label: 'Category' },
    { key: 'supplier', label: 'Supplier' },
    { key: 'unit', label: 'Unit' },
    { key: 'availableQuantity', label: 'Available' },
    { key: 'reorderLevel', label: 'Reorder at' },
    { key: 'lastPurchaseDate', label: 'Last purchase' },
    { key: 'status', label: 'Status', required: true },
]

const Inventory = () => {
    const records = useHydratedRows(getInventoryItems, hydrateInventoryItemsFromApi)
    return (
    <InventoryRegister
        connected={usesCampusApiForKey(INVENTORY_ITEMS_STORAGE_KEY)}
        records={records}
        columns={columns}
        categories={CATEGORIES}
        caption='Housekeeping inventory register'
        title='Housekeeping inventory'
        description='Read-only shared stock for cleaning chemicals, equipment and consumables. Submit an inventory requirement when replenishment is needed.'
        rowKey='productId'
        viewPath={(item) => `/housekeeping-manager/inventory/view-item/${item.productId}`}
    />
    )
}

export default Inventory
