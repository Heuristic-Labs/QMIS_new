import React, { useCallback } from 'react'
import AdminLiveDataList from '../../Components/AdminLiveDataList'
import { getRoutes, hydrateRoutesFromApi } from '../../../TransportManager/RouteManagement/routeManagementData'

const COLUMNS = [
    { key: 'id', label: 'Route ID' },
    { key: 'routeName', label: 'Route Name' },
    { key: 'startLocation', label: 'Start Location' },
    { key: 'endLocation', label: 'End Location' },
    { key: 'vehicleNumber', label: 'Vehicle No.' },
    { key: 'driverName', label: 'Driver' },
    { key: 'driverContact', label: 'Driver Contact' },
]

export default function RouteDetailsList() {
    const loadRows = useCallback(async () => {
        await hydrateRoutesFromApi()
        return getRoutes().map((row) => ({
            ...row,
            id: row.id || '—',
            routeName: row.routeName || '—',
            startLocation: row.startLocation || '—',
            endLocation: row.endLocation || '—',
            vehicleNumber: row.vehicleNumber || '—',
            driverName: row.driverName || '—',
            driverContact: row.driverContact || '—',
        }))
    }, [])

    return (
        <AdminLiveDataList
            title='Route Details List'
            description='Live transport routes collection (managed via Transport Manager portal).'
            columns={COLUMNS}
            loadRows={loadRows}
            searchKeys={['id', 'routeName', 'startLocation', 'endLocation', 'vehicleNumber', 'driverName']}
        />
    )
}
