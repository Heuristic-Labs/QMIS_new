import { useEffect, useState } from 'react'
import OperationsReportWorkspace from '../../../Common/operations/OperationsReportWorkspace'
import { StatusBadge } from '../../../Common/ui'
import { canUseOpsApi, listOpsCollectionApi } from '../../../services/opsApi'
import { REPORT_TYPES } from './reportsData'

const Reports = () => {
    const [tasks, setTasks] = useState([])
    const [inventory, setInventory] = useState([])
    const [schedules, setSchedules] = useState([])

    useEffect(() => {
        if (!canUseOpsApi()) return undefined
        let cancelled = false
        Promise.all([
            listOpsCollectionApi('hk-tasks').catch(() => []),
            listOpsCollectionApi('hk-inventory').catch(() => []),
            listOpsCollectionApi('hk-schedules').catch(() => []),
        ]).then(([taskRows, inventoryRows, scheduleRows]) => {
            if (cancelled) return
            setTasks(Array.isArray(taskRows) ? taskRows : [])
            setInventory(Array.isArray(inventoryRows) ? inventoryRows : [])
            setSchedules(Array.isArray(scheduleRows) ? scheduleRows : [])
        })
        return () => { cancelled = true }
    }, [])

    const definitions = {
        'Task Completion Report': {
            rows: tasks.map((row) => ({
                task: row.task || row.title || row.name,
                assignedTo: row.assignedTo || row.staff || '—',
                zone: row.zone || row.area || '—',
                completed: row.completed || (String(row.status || '').toLowerCase() === 'completed' ? 'Yes' : 'No'),
                date: row.date || row.taskDate || '',
            })),
            rowKey: (row) => `${row.task}-${row.date}`,
            dateKey: 'date',
            searchPlaceholder: 'Search task, staff member or zone…',
            columns: [
                { key: 'task', label: 'Task', required: true },
                { key: 'assignedTo', label: 'Assigned to', required: true },
                { key: 'zone', label: 'Zone', required: true },
                { key: 'completed', label: 'Completed', required: true, render: (row) => <StatusBadge status={row.completed === 'Yes' ? 'Completed' : 'Pending'} label={row.completed} /> },
                { key: 'date', label: 'Task date', required: true },
            ],
        },
        'Supply Usage Report': {
            rows: inventory.map((row) => ({
                item: row.item || row.name,
                quantityUsed: row.quantityUsed || row.consumed || '',
                zone: row.zone || '—',
                period: row.period || '',
            })),
            rowKey: (row) => `${row.item}-${row.zone}`,
            searchPlaceholder: 'Search supply, zone or period…',
            columns: [
                { key: 'item', label: 'Supply', required: true },
                { key: 'quantityUsed', label: 'Used', required: true },
                { key: 'zone', label: 'Zone', required: true },
                { key: 'period', label: 'Reporting period', required: true },
            ],
        },
        'Zone Cleaning Report': {
            rows: schedules.map((row) => ({
                zone: row.zone || row.area || row.name,
                lastCleaned: row.lastCleaned || row.date || '',
                status: row.status || '—',
                staff: row.staff || row.assignedTo || '—',
            })),
            rowKey: 'zone',
            dateKey: 'lastCleaned',
            searchPlaceholder: 'Search zone, status or staff member…',
            columns: [
                { key: 'zone', label: 'Zone', required: true },
                { key: 'lastCleaned', label: 'Last cleaned', required: true },
                { key: 'status', label: 'Cleaning state', required: true, render: (row) => <StatusBadge status={row.status} /> },
                { key: 'staff', label: 'Assigned staff', required: true },
            ],
        },
        'Low Stock Report': {
            rows: inventory.filter((row) => Number(row.quantity || row.currentQty || 0) <= Number(row.reorderLevel || 0)).map((row) => ({
                item: row.item || row.name,
                currentQty: row.quantity || row.currentQty || 0,
                reorderLevel: row.reorderLevel || 0,
            })),
            rowKey: 'item',
            searchPlaceholder: 'Search low-stock supply…',
            columns: [
                { key: 'item', label: 'Supply', required: true },
                { key: 'currentQty', label: 'Current quantity', required: true },
                { key: 'reorderLevel', label: 'Reorder level', required: true },
            ],
        },
    }

    return (
        <OperationsReportWorkspace
            title='Housekeeping reports'
            description='Review task completion, supply usage, zone readiness and replenishment risk from campus housekeeping records.'
            integrationTitle={canUseOpsApi() ? 'Housekeeping reports loaded from the server' : 'Housekeeping reporting service not connected'}
            integrationDescription='Rows come from housekeeping tasks, schedules and inventory collections. Empty tables mean no matching campus records were returned.'
            reportTypes={REPORT_TYPES}
            definitions={definitions}
        />
    )
}

export default Reports
