import { applyWorkflowDecision, WORKFLOW_TYPES } from '../approvals/approvalEngine.js'
import {
    canUseActivitiesApi,
    createActivityApi,
    deleteActivityApi,
    listActivitiesApi,
    updateActivityApi,
    approveActivityApi as approveActivityOnServer,
} from '../../services/activitiesApi.js'
import { isApiActivitiesEnabled } from '../../services/apiClient.js'
import { dmyToIso, isoToDmy } from '../../services/documentsApi.js'

const STORAGE_KEY = 'school-erp-activities'

export const MD_APPROVAL_STATUS = {
    PENDING: 'Pending',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
}

export const mdApprovalBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
}

// Demo DEFAULT_ACTIVITIES seed removed — getActivities never auto-writes fixtures into storage.
let apiActivities = []
let _memoryActivities = null

const mapApiActivity = (row) => ({
    ...row,
    eventDate: isoToDmy(row.eventDate) || row.eventDate,
    submittedDate: isoToDmy(row.submittedDate) || row.submittedDate,
    fromApi: true,
})

export const hydrateActivitiesFromApi = async (type) => {
    const rows = (await listActivitiesApi(type)).map(mapApiActivity)
    if (type) {
        apiActivities = [...apiActivities.filter((item) => item.type !== type), ...rows]
    } else {
        apiActivities = rows
    }
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(STORAGE_KEY)
        }
    } catch {
        /* ignore */
    }
    return type ? rows : apiActivities
}

export const clearActivitiesMemory = () => {
    apiActivities = []
}

const toApiPayload = (payload) => ({
    type: payload.type,
    eventName: payload.eventName,
    eventType: payload.eventType,
    className: payload.className,
    eventDate: dmyToIso(payload.eventDate) || payload.eventDate,
    startTime: payload.startTime,
    endTime: payload.endTime,
    venue: payload.venue,
    coordinator: payload.coordinator,
    coach: payload.coach,
    description: payload.description,
    players: payload.players,
})

export const addActivityViaApi = async (payload) => {
    const mapped = mapApiActivity(await createActivityApi(toApiPayload(payload)))
    apiActivities = [mapped, ...apiActivities.filter((item) => item.id !== mapped.id)]
    notifyCalendarUpdated()
    return mapped
}

export const updateActivityViaApi = async (id, payload) => {
    const mapped = mapApiActivity(await updateActivityApi(id, toApiPayload({ ...payload, type: payload.type })))
    apiActivities = apiActivities.map((item) => (item.id === mapped.id ? mapped : item))
    notifyCalendarUpdated()
    return mapped
}

export const approveActivityViaApi = async (id, status) => {
    const mapped = mapApiActivity(await approveActivityOnServer(id, status))
    apiActivities = apiActivities.map((item) => (item.id === mapped.id ? mapped : item))
    notifyCalendarUpdated()
    return mapped
}

export const deleteActivityViaApi = async (id) => {
    await deleteActivityApi(id)
    apiActivities = apiActivities.filter((item) => item.id !== id)
    notifyCalendarUpdated()
}

export const getActivities = () => {
    if (canUseActivitiesApi() || isApiActivitiesEnabled()) {
        return [...apiActivities]
    }
    if (_memoryActivities && Array.isArray(_memoryActivities)) {
        return _memoryActivities
    }
    try {
        if (typeof localStorage !== 'undefined') {
            const stored = localStorage.getItem(STORAGE_KEY)
            if (stored) {
                const parsed = JSON.parse(stored)
                const records = Array.isArray(parsed) ? parsed : []
                // Fail-closed: never merge/write demo fixtures into storage when empty.
                _memoryActivities = records
                return _memoryActivities
            }
        }
    } catch {
        /* ignore */
    }
    _memoryActivities = []
    return _memoryActivities
}

export const saveActivities = (records) => {
    if (canUseActivitiesApi()) return
    _memoryActivities = records
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
        }
    } catch {
        /* ignore */
    }
}

export const getActivitiesByType = (type) =>
    getActivities().filter((item) => item.type === type)

export const getChessResultActivities = () =>
    getActivitiesByType('sports').filter((item) => {
        const eventName = String(item.eventName || '').toLowerCase()
        const eventType = String(item.eventType || '').toLowerCase()
        return eventName.includes('chess') || eventType.includes('chess')
    })

export const getActivityById = (id) =>
    getActivities().find((item) => item.id === id) ?? null

export const CALENDAR_UPDATED_EVENT = 'schoolerp-calendar-updated'

const ACTIVITY_TYPE_LABELS = {
    cultural: 'Cultural',
    sports: 'Sports',
    competition: 'Competition',
}

export const parseActivityDateToIso = (dateStr) => {
    if (!dateStr) return ''
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr
    const parts = String(dateStr).split('-')
    if (parts.length === 3 && parts[0].length === 2) {
        const [dd, mm, yyyy] = parts
        return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`
    }
    return ''
}

export function notifyCalendarUpdated() {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(CALENDAR_UPDATED_EVENT))
    }
}

export const getActivityCalendarItems = () =>
    getActivities()
        .filter((item) => item.mdApprovalStatus !== MD_APPROVAL_STATUS.REJECTED)
        .map((activity) => {
            const startDate = parseActivityDateToIso(activity.eventDate)
            if (!startDate) return null

            const typeLabel = ACTIVITY_TYPE_LABELS[activity.type] || activity.type
            const pendingNote =
                activity.mdApprovalStatus === MD_APPROVAL_STATUS.PENDING
                    ? ' (Pending Super Admin approval)'
                    : ''
            const timeRange =
                activity.startTime && activity.endTime
                    ? `${activity.startTime} – ${activity.endTime}`
                    : ''

            return {
                id: `cal-${activity.id}`,
                type: 'event',
                title: activity.eventName,
                startDate,
                endDate: startDate,
                description: [
                    typeLabel,
                    activity.eventType,
                    activity.venue,
                    activity.className,
                    timeRange,
                    activity.description,
                ]
                    .filter(Boolean)
                    .join(' · ') + pendingNote,
                activityId: activity.id,
            }
        })
        .filter(Boolean)

export const generateActivityId = (type) => {
    const prefix = type === 'cultural' ? 'ACT-CUL' : type === 'sports' ? 'ACT-SPT' : 'ACT-CMP'
    const list = getActivities().filter((item) => item.type === type)
    const max = list.reduce((acc, item) => {
        const num = Number(item.id.replace(`${prefix}-`, ''))
        return Number.isFinite(num) ? Math.max(acc, num) : acc
    }, 0)
    return `${prefix}-${String(max + 1).padStart(3, '0')}`
}

export const formatSubmittedDate = () =>
    new Date().toLocaleDateString('en-GB').replace(/\//g, '-')

export const formatEventDate = (date) => {
    if (!date) return ''
    if (typeof date === 'string') return date
    return date.toLocaleDateString('en-GB').replace(/\//g, '-')
}

export const formatTimeLabel = (timeValue) => {
    if (!timeValue) return ''
    const [hours, minutes] = timeValue.split(':')
    const hour = Number(hours)
    if (!Number.isFinite(hour)) return timeValue
    const suffix = hour >= 12 ? 'PM' : 'AM'
    const hour12 = hour % 12 || 12
    return `${String(hour12).padStart(2, '0')}:${minutes} ${suffix}`
}

export const parseTimeForInput = (timeLabel) => {
    if (!timeLabel) return ''
    const match = String(timeLabel).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
    if (!match) return timeLabel.includes(':') && !/\s/i.test(timeLabel) ? timeLabel : ''
    let hour = Number(match[1])
    const minutes = match[2]
    const period = match[3].toUpperCase()
    if (period === 'PM' && hour !== 12) hour += 12
    if (period === 'AM' && hour === 12) hour = 0
    return `${String(hour).padStart(2, '0')}:${minutes}`
}

export const parseEventDateForInput = (dateStr) => {
    if (!dateStr) return new Date()
    const parts = String(dateStr).split('-')
    if (parts.length === 3 && parts[0].length === 2) {
        const [dd, mm, yyyy] = parts
        return new Date(Number(yyyy), Number(mm) - 1, Number(dd))
    }
    if (parts.length === 3 && parts[0].length === 4) {
        const [yyyy, mm, dd] = parts
        return new Date(Number(yyyy), Number(mm) - 1, Number(dd))
    }
    return new Date(dateStr)
}

export const addActivity = (payload) => {
    const record = {
        id: payload.id || generateActivityId(payload.type),
        type: payload.type,
        eventName: payload.eventName,
        eventType: payload.eventType,
        className: payload.className,
        eventDate: payload.eventDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        venue: payload.venue,
        coordinator: payload.coordinator || '',
        coach: payload.coach || '',
        description: payload.description,
        submittedBy: payload.submittedBy,
        mdApprovalStatus: payload.mdApprovalStatus,
        submittedDate: payload.submittedDate || formatSubmittedDate(),
        players: Array.isArray(payload.players) ? payload.players : [],
    }
    saveActivities([record, ...getActivities()])
    notifyCalendarUpdated()
    return record
}

export const updateActivity = (id, payload) => {
    const records = getActivities()
    const index = records.findIndex((item) => item.id === id)
    if (index === -1) return null

    const updated = {
        ...records[index],
        eventName: payload.eventName,
        eventType: payload.eventType,
        className: payload.className,
        eventDate: payload.eventDate,
        startTime: payload.startTime,
        endTime: payload.endTime,
        venue: payload.venue,
        coordinator: payload.coordinator ?? records[index].coordinator,
        coach: payload.coach ?? records[index].coach,
        description: payload.description,
        mdApprovalStatus: payload.mdApprovalStatus ?? records[index].mdApprovalStatus,
        players: Array.isArray(payload.players) ? payload.players : records[index].players || [],
    }

    records[index] = updated
    saveActivities(records)
    notifyCalendarUpdated()
    return updated
}

export const deleteActivity = (id) => {
    const records = getActivities().filter((item) => item.id !== id)
    saveActivities(records)
    notifyCalendarUpdated()
}

export const updateActivityMdApproval = (id, status) => {
    const next = getActivities().map((item) =>
        item.id === id ? { ...item, mdApprovalStatus: status } : item,
    )
    saveActivities(next)
    notifyCalendarUpdated()
    return next.find((item) => item.id === id) ?? null
}

export const advanceActivityWorkflow = ({
    activityId,
    decision,
    actor,
    actorRole,
    remarks,
}) => {
    const list = getActivities()
    const index = list.findIndex((a) => a.id === activityId)
    if (index === -1) throw new Error(`Activity not found: ${activityId}`)

    const current = list[index]
    const updated = applyWorkflowDecision({
        workflowType: WORKFLOW_TYPES.EXTRA_CURRICULAR_ACTIVITY,
        entity: {
            ...current,
            status: current.approvalStatus || current.mdApprovalStatus || 'Submitted',
        },
        decision,
        actor,
        actorRole,
        remarks,
    })

    updated.approvalStatus = updated.status
    if (updated.status === 'Approved') {
        updated.mdApprovalStatus = MD_APPROVAL_STATUS.APPROVED
    } else if (updated.status === 'Rejected') {
        updated.mdApprovalStatus = MD_APPROVAL_STATUS.REJECTED
    } else {
        updated.mdApprovalStatus = MD_APPROVAL_STATUS.PENDING
    }

    list[index] = updated
    saveActivities(list)
    notifyCalendarUpdated()
    return updated
}

export const enrollStudentInActivity = (activityId, student) => {
    const list = getActivities()
    const index = list.findIndex((a) => a.id === activityId)
    if (index === -1) return null

    const participants = list[index].participants || []
    if (participants.some((p) => p.studentId === student.studentId)) {
        return list[index]
    }

    const newParticipant = {
        studentId: student.studentId || `STU-${Date.now()}`,
        studentName: student.studentName || student.name || 'Student',
        className: student.className || 'General',
        enrolledAt: new Date().toLocaleDateString('en-GB'),
        attended: false,
        result: 'Enrolled',
        award: null,
    }

    list[index].participants = [...participants, newParticipant]
    list[index].participantCount = list[index].participants.length
    saveActivities(list)
    return list[index]
}

export const updateStudentActivityAttendance = (activityId, studentId, attended, result = '', award = '') => {
    const list = getActivities()
    const index = list.findIndex((a) => a.id === activityId)
    if (index === -1) return null

    const participants = (list[index].participants || []).map((p) => {
        if (p.studentId === studentId) {
            return {
                ...p,
                attended: Boolean(attended),
                result: result || p.result || (attended ? 'Attended' : 'Absent'),
                award: award !== undefined ? award : p.award,
            }
        }
        return p
    })

    list[index].participants = participants
    saveActivities(list)
    return list[index]
}

export const getPersonInCharge = (activity, personField) =>
    activity[personField] || activity.coordinator || activity.coach || '—'
