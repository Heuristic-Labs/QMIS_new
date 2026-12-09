import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import OperationsInventoryDetail from '../../../Common/operations/OperationsInventoryDetail'
import { IntegrationNotice } from '../../../Common/ui'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import {
    getInventoryItemById,
    hydrateInventoryItemsFromApi,
    INVENTORY_ITEMS_STORAGE_KEY,
} from './inventoryData'

const ViewInventoryItem = () => {
    const { id } = useParams()
    const apiLive = usesCampusApiForKey(INVENTORY_ITEMS_STORAGE_KEY)
    const [source, setSource] = useState(null)
    const [hydrating, setHydrating] = useState(apiLive)

    useEffect(() => {
        let cancelled = false
        const resolve = () => {
            if (cancelled) return
            setSource(getInventoryItemById(id) || null)
            setHydrating(false)
        }
        if (apiLive) {
            hydrateInventoryItemsFromApi().finally(resolve)
        } else {
            resolve()
        }
        return () => { cancelled = true }
    }, [id, apiLive])

    const item = source && {
        id: source.itemId,
        name: source.itemName,
        code: source.itemCode,
        category: source.category,
        description: source.description,
        availableQuantity: source.availableQuantity,
        reorderLevel: source.reorderLevel,
        unit: source.unit,
        unitCost: source.unitCost,
        stockValue: source.stockValue,
        supplier: source.supplier,
        supplierContact: source.supplierContact,
        purchaseDate: source.purchaseDate,
        invoiceNumber: source.invoiceNumber,
    }

    return (
        <section className='space-y-4'>
            {apiLive && (
                <IntegrationNotice
                    state={hydrating ? 'syncing' : (item ? 'connected' : 'failed')}
                    title={hydrating ? 'Loading inventory item' : (item ? 'Connected to stationery inventory' : 'Item not found')}
                    description='Detail view uses hydrated inventory only. Catalog fallback with invented supplier contacts is disabled.'
                />
            )}
            <OperationsInventoryDetail item={item} backPath='/stationery-store-manager/inventory' itemLabel='Item' showCost />
        </section>
    )
}

export default ViewInventoryItem
