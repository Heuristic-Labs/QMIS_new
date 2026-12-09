import { getIncidentDueAt, getIncidentSlaHours } from '../operations/incidentState'
import { isApiAuthEnabled } from '../../services/apiClient'
import {
    getCampusMemory,
    hydrateCampusKey,
    saveCampusJson,
    usesCampusApiForKey,
} from '../../services/campusJsonStore'
import { ensureSeed, saveJson } from './storage'

export const INCIDENT_KEY = 'schoolerp-security-incidents-v1'

const SEED = [
    {
        id: 'REP001',
        incidentType: 'Unauthorized Entry Attempt',
        date: '05-08-2025',
        time: '10:20',
        location: 'Main Gate',
        description: 'Visitor attempted entry without approval.',
        reportTo: 'Suresh Kumar',
        reportedBy: 'CSO / Gate Keeper',
        priority: 'High',
        status: 'Open',
        assignedTo: 'Suresh Kumar',
    },
]

const incidentTimestamp = (incident) => {
    if (incident.createdAt) return incident.createdAt
    const isoDate = /^\d{4}-\d{2}-\d{2}$/.test(incident.date || '')
        ? incident.date
        : (incident.date || '').replace(/^(\d{2})-(\d{2})-(\d{4})$/, '$3-$2-$1')
    const parsed = new Date(`${isoDate}T${incident.time || '00:00'}:00`)
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString()
}

const normalizeIncident = (incident) => {
    const createdAt = incidentTimestamp(incident)
    const priority = incident.priority || 'Medium'
    return {
        ...incident,
        priority,
        status: incident.status || 'Open',
        assignedTo: incident.assignedTo || incident.reportTo || 'Gate Keeper Manager',
        slaHours: incident.slaHours || getIncidentSlaHours(priority),
        createdAt,
        dueAt: incident.dueAt || getIncidentDueAt(createdAt, priority),
        history: Array.isArray(incident.history) && incident.history.length
            ? incident.history
            : [{ at: createdAt, actor: incident.reportedBy || 'CSO / Gate Keeper', status: incident.status || 'Open', note: 'Incident reported' }],
    }
}

const apiIncidentsMode = () => usesCampusApiForKey(INCIDENT_KEY) || isApiAuthEnabled()

export const hydrateIncidentsFromApi = () => {
    if (!usesCampusApiForKey(INCIDENT_KEY)) return Promise.resolve(false)
    return hydrateCampusKey(INCIDENT_KEY, [])
}

export const getIncidents = () => {
    if (usesCampusApiForKey(INCIDENT_KEY)) {
        const mem = getCampusMemory(INCIDENT_KEY)
        if (mem != null) return mem.map(normalizeIncident)
        hydrateCampusKey(INCIDENT_KEY, [])
        return []
    }
    // API auth without ops — fail closed; never ensureSeed(SEED)
    if (isApiAuthEnabled()) return []
    return ensureSeed(INCIDENT_KEY, SEED).map(normalizeIncident)
}

export const getIncidentById = (id) => getIncidents().find((item) => item.id === id) ?? null

const persistIncidents = (rows) => {
    if (usesCampusApiForKey(INCIDENT_KEY)) {
        saveCampusJson(INCIDENT_KEY, rows)
        return
    }
    if (isApiAuthEnabled()) return
    saveJson(INCIDENT_KEY, rows)
}

export const addIncident = (payload) => {
    if (apiIncidentsMode() && !usesCampusApiForKey(INCIDENT_KEY)) {
        throw new Error('Incident reporting requires the gate-incidents ops API.')
    }
    const rows = getIncidents()
    const createdAt = incidentTimestamp(payload)
    const baseRecord = {
        id: payload.id?.trim() || `REP-${Date.now()}`,
        incidentType: payload.incidentType,
        date: payload.date,
        time: payload.time,
        location: payload.location,
        description: payload.description,
        reportTo: payload.reportTo,
        reportedBy: payload.reportedBy || 'CSO / Gate Keeper',
        priority: payload.priority || 'Medium',
        status: 'Open',
        assignedTo: payload.assignedTo || payload.reportTo || 'Gate Keeper Manager',
        createdAt,
    }
    const record = normalizeIncident(baseRecord)
    persistIncidents([record, ...rows.filter((item) => item.id !== record.id)])
    return record
}

export const updateIncident = (id, patch, actor = 'Gate Keeper Manager', note = 'Incident updated') => {
    if (apiIncidentsMode() && !usesCampusApiForKey(INCIDENT_KEY)) {
        return null
    }
    const rows = getIncidents()
    let updated = null
    const next = rows.map((incident) => {
        if (incident.id !== id) return incident
        updated = normalizeIncident({
            ...incident,
            ...patch,
            history: [
                ...incident.history,
                {
                    at: new Date().toISOString(),
                    actor,
                    status: patch.status || incident.status,
                    note,
                },
            ],
        })
        return updated
    })
    if (updated) persistIncidents(next)
    return updated
}

export const incidentsUseCampusApi = () => usesCampusApiForKey(INCIDENT_KEY)
export const incidentsApiAuthFailClosed = () => apiIncidentsMode()
