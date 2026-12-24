import { useEffect, useState } from 'react'
import OperationsReportWorkspace from '../../../Common/operations/OperationsReportWorkspace'
import { StatusBadge } from '../../../Common/ui'
import { canUseOpsApi, listOpsCollectionApi } from '../../../services/opsApi'
import { REPORT_TYPES } from './reportsData'

const Reports = () => {
    const [requests, setRequests] = useState([])
    const [inspections, setInspections] = useState([])
    const [inventory, setInventory] = useState([])
    const [building, setBuilding] = useState([])

    useEffect(() => {
        if (!canUseOpsApi()) return undefined
        let cancelled = false
        Promise.all([
            listOpsCollectionApi('maint-requests').catch(() => []),
            listOpsCollectionApi('maint-inspections').catch(() => []),
            listOpsCollectionApi('maint-inventory').catch(() => []),
            listOpsCollectionApi('maint-building-register').catch(() => []),
        ]).then(([requestRows, inspectionRows, inventoryRows, buildingRows]) => {
            if (cancelled) return
            setRequests(Array.isArray(requestRows) ? requestRows : [])
            setInspections(Array.isArray(inspectionRows) ? inspectionRows : [])
            setInventory(Array.isArray(inventoryRows) ? inventoryRows : [])
            setBuilding(Array.isArray(buildingRows) ? buildingRows : [])
        })
        return () => { cancelled = true }
    }, [])

    const definitions = {
        'Work Order Resolution Report': {
            rows: requests.map((row) => ({
                orderId: row.requestId || row.id,
                serviceType: row.serviceType || row.requestType || row.category || '—',
                location: row.location || '—',
                technician: row.technician || row.assignedTo || '—',
                status: row.status || '—',
                reportedDate: row.reportedDate || row.submittedDate || row.date || '',
                cost: row.cost || row.amount || '',
            })),
            rowKey: (row) => `${row.orderId}-${row.reportedDate}`,
            dateKey: 'reportedDate',
            searchPlaceholder: 'Search order ID, trade, location or technician…',
            columns: [
                { key: 'orderId', label: 'Work Order', required: true },
                { key: 'serviceType', label: 'Service Category', required: true },
                { key: 'location', label: 'Location', required: true },
                { key: 'technician', label: 'Technician', required: true },
                { key: 'status', label: 'Status', required: true, render: (row) => <StatusBadge status={row.status} /> },
                { key: 'reportedDate', label: 'Reported Date', required: true },
                { key: 'cost', label: 'Cost Incurred' },
            ],
        },
        'Preventive Maintenance Compliance': {
            rows: inspections.map((row) => ({
                asset: row.assetName || row.asset,
                frequency: row.frequency || '—',
                lastCheck: row.inspectionDate || row.lastCheck || '',
                nextDue: row.nextDueDate || row.nextDue || '',
                compliance: row.safetyStatus || row.condition || row.compliance || '—',
                technician: row.inspector || row.technician || '—',
            })),
            rowKey: 'asset',
            dateKey: 'lastCheck',
            searchPlaceholder: 'Search equipment asset or technician…',
            columns: [
                { key: 'asset', label: 'Equipment / Asset', required: true },
                { key: 'frequency', label: 'Inspection Frequency', required: true },
                { key: 'lastCheck', label: 'Last Inspected', required: true },
                { key: 'nextDue', label: 'Next Due Date', required: true },
                { key: 'compliance', label: 'Compliance', required: true, render: (row) => <StatusBadge status={row.compliance} /> },
                { key: 'technician', label: 'Assigned Specialist', required: true },
            ],
        },
        'DG GenSet & Power Logging': {
            rows: building.filter((row) => /dg|power|genset/i.test(String(row.category || row.location || ''))).map((row) => ({
                date: row.date || '',
                runningHours: row.runningHours || '—',
                fuelAdded: row.fuelAdded || '—',
                fuelBalance: row.fuelBalance || '—',
                gridOutageReason: row.remarks || row.category || '—',
                operator: row.operator || '—',
            })),
            rowKey: (row) => `${row.date}-${row.runningHours}`,
            dateKey: 'date',
            searchPlaceholder: 'Search outage date or reason…',
            columns: [
                { key: 'date', label: 'Date', required: true },
                { key: 'runningHours', label: 'Running hours' },
                { key: 'fuelAdded', label: 'Fuel added' },
                { key: 'fuelBalance', label: 'Fuel balance' },
                { key: 'gridOutageReason', label: 'Reason', required: true },
                { key: 'operator', label: 'Operator' },
            ],
        },
        'Critical Spares Reorder Report': {
            rows: inventory.filter((row) => Number(row.quantity || row.currentQty || 0) <= Number(row.reorderLevel || 0)).map((row) => ({
                item: row.item || row.name,
                category: row.category || '—',
                currentQty: row.quantity || row.currentQty || 0,
                reorderLevel: row.reorderLevel || 0,
                deficit: Math.max(0, Number(row.reorderLevel || 0) - Number(row.quantity || row.currentQty || 0)),
                urgency: row.urgency || 'High',
            })),
            rowKey: 'item',
            searchPlaceholder: 'Search spare parts…',
            columns: [
                { key: 'item', label: 'Spare / Material', required: true },
                { key: 'category', label: 'Category', required: true },
                { key: 'currentQty', label: 'In Stock', required: true },
                { key: 'reorderLevel', label: 'Reorder Level', required: true },
                { key: 'deficit', label: 'Indent Deficit', required: true },
                { key: 'urgency', label: 'Priority', required: true, render: (row) => <StatusBadge status={row.urgency} /> },
            ],
        },
    }

    return (
        <OperationsReportWorkspace
            reportTypes={REPORT_TYPES}
            definitions={definitions}
            title='Maintenance Reports & Performance Analytics'
            description='Audit work order turnaround, equipment preventive maintenance compliance, diesel generator backup metrics, and critical spares availability from campus maintenance records.'
            integrationTitle={canUseOpsApi() ? 'Maintenance reports loaded from the server' : 'Maintenance reporting service not connected'}
            integrationDescription='Rows come from maintenance requests, inspections, inventory and building registers. Empty tables mean no matching campus records were returned.'
            caption='Campus maintenance analytics dashboard'
        />
    )
}

export default Reports
