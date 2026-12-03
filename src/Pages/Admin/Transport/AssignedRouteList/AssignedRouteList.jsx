import React, { useCallback } from 'react'
import AdminLiveDataList from '../../Components/AdminLiveDataList'
import {
    getStudentTransports,
    hydrateStudentTransportsFromApi,
} from '../../../TransportManager/StudentTransport/studentTransportData'

const COLUMNS = [
    { key: 'studentName', label: 'Student Name' },
    { key: 'admissionNumber', label: 'Admission No.' },
    { key: 'classSection', label: 'Class / Section' },
    { key: 'routeName', label: 'Route Name' },
    { key: 'startLocation', label: 'Boarding Stop' },
    { key: 'vehicleNumber', label: 'Vehicle No.' },
    { key: 'driverName', label: 'Driver' },
    { key: 'feesStructure', label: 'Fee Plan' },
]

export default function AssignedRouteList() {
    const loadRows = useCallback(async () => {
        await hydrateStudentTransportsFromApi()
        return getStudentTransports().map((row) => ({
            ...row,
            admissionNumber: row.admissionNumber || '—',
            classSection: row.classSection || '—',
            routeName: row.routeName || '—',
            startLocation: row.startLocation || '—',
            vehicleNumber: row.vehicleNumber || '—',
            driverName: row.driverName || '—',
            feesStructure: row.feesStructure || '—',
        }))
    }, [])

    return (
        <AdminLiveDataList
            title='Assigned Route List'
            description='Live student transport assignments from the campus transport collection.'
            columns={COLUMNS}
            loadRows={loadRows}
            searchKeys={['studentName', 'admissionNumber', 'classSection', 'routeName', 'startLocation', 'vehicleNumber']}
        />
    )
}
