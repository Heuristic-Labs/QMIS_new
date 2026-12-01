import { getAnnouncementsForRole, hydrateAnnouncementsFromApi } from '../../../Common/Announcement/announcementData'
import { hydrateCampusKey, loadCampusJson } from '../../../services/campusJsonStore'
import { MAINT_DUTY_KEY, MAINT_INVENTORY_KEY, MAINT_REQUEST_KEY, MAINT_SCHEDULE_KEY } from '../maintenanceOpsData'

export async function loadMaintenanceDashboard() {
    await Promise.all([
        hydrateCampusKey(MAINT_REQUEST_KEY),
        hydrateCampusKey(MAINT_INVENTORY_KEY),
        hydrateCampusKey(MAINT_SCHEDULE_KEY),
        hydrateCampusKey(MAINT_DUTY_KEY),
        hydrateAnnouncementsFromApi().catch(() => []),
    ])
    const requests = loadCampusJson(MAINT_REQUEST_KEY, [])
    const inventory = loadCampusJson(MAINT_INVENTORY_KEY, [])
    const schedules = loadCampusJson(MAINT_SCHEDULE_KEY, [])
    const duties = loadCampusJson(MAINT_DUTY_KEY, [])
    const notices = getAnnouncementsForRole('maintenancemanager') || []
    const low = inventory.filter((row) => {
        const qty = Number(row.quantity ?? row.availableQuantity)
        const min = Number(row.minStock ?? row.reorderLevel)
        return Number.isFinite(qty) && Number.isFinite(min) && qty <= min
    })
    const pending = requests.filter((row) => String(row.status || '').toLowerCase() === 'pending')
    const openOrders = requests.filter((row) => !['completed', 'closed', 'rejected'].includes(String(row.status || '').toLowerCase()))
    return {
        summaryCards: [
            { label: 'Active Work Orders', value: String(openOrders.length), sub: 'Open maintenance requests' },
            { label: 'Preventive Schedules Due', value: String(schedules.filter((row) => String(row.status || '').toLowerCase() !== 'paused').length), sub: 'Active schedules' },
            { label: 'DG GenSet Fuel Level', value: '—', sub: 'Not recorded on the work order' },
            { label: 'Open Helpdesk Tickets', value: String(openOrders.length), sub: 'Same open requests' },
            { label: 'Technicians On Duty', value: String(duties.filter((row) => String(row.status || '').toLowerCase() !== 'completed').length), sub: 'Duty allotments' },
            { label: 'Pending Approvals', value: String(pending.length), sub: 'Awaiting a decision' },
            { label: 'Equipment Inspected', value: String(inventory.length), sub: 'Materials on the register' },
        ],
        recentWorkOrders: requests.slice(0, 8).map((row) => ({
            orderId: row.id || row.requestId,
            serviceType: row.serviceType || row.type || row.title || 'Work',
            block: row.area || row.block || row.location || '—',
            technician: row.technician || row.staff || row.assignedTo || '—',
            status: row.status || '—',
        })),
        lowStockSpares: low.slice(0, 8).map((row) => ({
            item: row.item || row.name,
            availableQty: String(row.quantity ?? row.availableQuantity ?? ''),
            reorderLevel: String(row.minStock ?? row.reorderLevel ?? ''),
        })),
        pendingRequests: pending.slice(0, 8).map((row) => ({
            requestId: row.id || row.requestId,
            type: row.type || row.title || 'Request',
            status: row.status,
        })),
        recentAnnouncements: notices.slice(0, 4).map((row) => ({
            title: row.title,
            date: row.announcementDate || row.date || '',
        })),
    }
}

export const SUMMARY_CARDS = [
    { label: 'Active Work Orders', value: '8', sub: 'Electrical, plumbing, civil' },
    { label: 'Preventive Schedules Due', value: '4', sub: 'Substation, DG, pumps' },
    { label: 'DG GenSet Fuel Level', value: '85%', sub: '340 L available' },
    { label: 'Open Helpdesk Tickets', value: '5', sub: 'Campus maintenance' },
    { label: 'Technicians On Duty', value: '6', sub: 'Morning shift' },
    { label: 'Pending Approvals', value: '3', sub: 'AMC & spares purchase' },
    { label: 'Equipment Inspected', value: '18', sub: 'Of 22 critical assets' },
]

export const RECENT_WORK_ORDERS = [
    { orderId: 'WO-2026-0819', serviceType: 'Electrical (EB)', block: 'Block A — 2nd Floor', technician: 'K. Murugan', status: 'In Progress' },
    { orderId: 'WO-2026-0814', serviceType: 'Civil & Plumbing', block: 'Dining Hall', technician: 'S. Ramanathan', status: 'Completed' },
    { orderId: 'WO-2026-0802', serviceType: 'DG GenSet & Backup', block: 'Substation Yard', technician: 'Cummins AMC Engineer', status: 'Completed' },
    { orderId: 'WO-2026-0798', serviceType: 'Air Conditioning AMC', block: 'Server Room', technician: 'Blue Star AMC', status: 'Completed' },
]

export const LOW_STOCK_SPARES = [
    { item: 'MCB 32A Triple Pole (Schneider)', availableQty: '3', reorderLevel: '10' },
    { item: '40W LED Panel Light 2x2', availableQty: '5', reorderLevel: '15' },
    { item: 'Float Valve 1" Brass', availableQty: '2', reorderLevel: '8' },
    { item: 'Engine Oil 15W40 (20L Can)', availableQty: '1', reorderLevel: '4' },
]

export const PENDING_REQUESTS = [
    { requestId: 'REQ-MNT-2026-003', type: 'DG Major Service AMC', status: 'Pending' },
    { requestId: 'REQ-MNT-2026-002', type: 'Submersible Pump Spares', status: 'Pending' },
    { requestId: 'REQ-MNT-2026-001', type: 'HT Transformer BDV Oil Test', status: 'Approved' },
]

export const RECENT_ANNOUNCEMENTS = [
    { title: 'Scheduled TANGEDCO Substation Maintenance & DG Power Backup', date: '21-10-2026' },
    { title: 'Quarterly Fire Hydrant Booster Pump Testing Completed', date: '15-10-2026' },
    { title: 'Pre-Monsoon Roof Drainage & Stormwater Line Clearing', date: '10-10-2026' },
]

export const taskStatusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    'In Progress': 'bg-[#2196F333] text-[#2196F3]',
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
}

export const requestStatusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
}

