import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import CanteenOrderDetail from '../../../Common/operations/CanteenOrderDetail'
import { IntegrationNotice } from '../../../Common/ui'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import { getOrders, hydrateOrdersFromApi, ORDERS_STORAGE_KEY } from './ordersData'

const ViewOrder = () => {
    const { id } = useParams()
    const apiLive = usesCampusApiForKey(ORDERS_STORAGE_KEY)
    const [order, setOrder] = useState(null)
    const [hydrating, setHydrating] = useState(apiLive)

    useEffect(() => {
        let cancelled = false
        const resolve = () => {
            if (cancelled) return
            const found = getOrders().find((entry) => entry.orderId === id || entry.id === id) || null
            setOrder(found)
            setHydrating(false)
        }
        if (apiLive) {
            hydrateOrdersFromApi().finally(resolve)
        } else {
            resolve()
        }
        return () => { cancelled = true }
    }, [id, apiLive])

    return (
        <section className='space-y-4'>
            {apiLive && (
                <IntegrationNotice
                    state={hydrating ? 'syncing' : 'connected'}
                    title={hydrating ? 'Loading order' : 'Connected to canteen orders'}
                    description='Order detail reads from getOrders() after hydrate. Demo Paid seed rows are not used.'
                />
            )}
            <CanteenOrderDetail order={order} backPath='/canteen-manager/orders' />
        </section>
    )
}

export default ViewOrder
