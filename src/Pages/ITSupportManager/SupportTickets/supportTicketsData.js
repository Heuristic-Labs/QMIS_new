import {
    getCampusMemory,
    hydrateCampusKey,
    loadCampusJson,
    saveCampusJson,
    usesCampusApiForKey,
} from '../../../services/campusJsonStore'
import { getTicketById as getDeptTicketById, getTickets } from '../../../Common/demoDomain/itTickets'

export const ISSUE_TYPES = ['Hardware', 'Software', 'Network']

export const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical']

/** Non-Academics PDF §4.5 lifecycle (primary). Legacy Open/Pending/Closed kept for existing rows. */
export const STATUS_OPTIONS = [
    'Raised',
    'Assigned',
    'In Progress',
    'Resolved',
    'Confirmed by Requester',
    'Open',
    'Pending',
    'Closed',
]

export const PDF_TICKET_STATUSES = [
    'Raised',
    'Assigned',
    'In Progress',
    'Resolved',
    'Confirmed by Requester',
]

export const normalizeTicketStatus = (status) => {
    const value = String(status || '').trim()
    if (value === 'Open') return 'Raised'
    if (value === 'Pending') return 'Assigned'
    if (value === 'Closed') return 'Confirmed by Requester'
    return value || 'Raised'
}

export const isTicketOpenStatus = (status) => {
    const value = normalizeTicketStatus(status).toLowerCase()
    return !['resolved', 'confirmed by requester', 'closed', 'completed', 'verified'].includes(value)
}

export const priorityBadgeColor = {
    Low: 'bg-[#2196F333] text-[#2196F3]',
    Medium: 'bg-[#FF980033] text-[#FF9800]',
    High: 'bg-[#FF572233] text-[#FF5722]',
    Critical: 'bg-[#FF000033] text-[#FF0000]',
}

export const statusBadgeColor = {
    Raised: 'bg-[#FF980033] text-[#FF9800]',
    Assigned: 'bg-[#9C27B033] text-[#9C27B0]',
    Open: 'bg-[#FF980033] text-[#FF9800]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    'In Progress': 'bg-[#2196F333] text-[#2196F3]',
    Resolved: 'bg-[#4CAF5033] text-[#4CAF50]',
    'Confirmed by Requester': 'bg-[#4CAF5033] text-[#4CAF50]',
    Closed: 'bg-[#4CAF5033] text-[#4CAF50]',
}

/** SUPPORT_TICKETS seed path retired — department ticketing SoT is `Common/demoDomain/itTickets`. */
const DEFAULT_SUPPORT_TICKETS = []

export const getTicketsForAsset = (assetId) =>
    getTickets().filter((ticket) => ticket.assetId && ticket.assetId === assetId)

export const getTicketById = (id) => getDeptTicketById(id)

export const SUPPORT_TICKETS_STORAGE_KEY = 'schoolerp-it-tickets-v1'

export function getSupportTickets() {
    if (usesCampusApiForKey(SUPPORT_TICKETS_STORAGE_KEY)) {
        const mem = getCampusMemory(SUPPORT_TICKETS_STORAGE_KEY)
        return Array.isArray(mem) ? mem : []
    }
    const rows = loadCampusJson(SUPPORT_TICKETS_STORAGE_KEY, [])
    return Array.isArray(rows) ? rows : []
}

export function saveSupportTickets(rows) {
    return saveCampusJson(SUPPORT_TICKETS_STORAGE_KEY, rows)
}

export function hydrateSupportTicketsFromApi() {
    if (!usesCampusApiForKey(SUPPORT_TICKETS_STORAGE_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(SUPPORT_TICKETS_STORAGE_KEY, [])
}

export const SUPPORT_TICKETS = DEFAULT_SUPPORT_TICKETS
