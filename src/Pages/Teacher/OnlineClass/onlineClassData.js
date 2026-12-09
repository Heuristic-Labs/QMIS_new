import {
    canUseAcademicsApi,
    listAcademicsCollectionApi,
    replaceAcademicsCollectionApi,
    stripAcademicsMeta,
} from '../../../services/academicsApi'
import { REPLACE_BLOCKED_MESSAGE } from '../../../services/campusLoadGuard'
import {
    getClasses as getCatalogClasses,
    getSections as getCatalogSections,
    getSubjects as getCatalogSubjects,
} from '../../../Common/RBAC/academicsCatalogData'
import { liveArray } from '../../../Common/RBAC/liveArray'
import { CLASS_LEVEL_OPTIONS } from '../../Admin/Class/ClassDetails/classDetailsOptions'
import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'

const FALLBACK_CLASSES = []
const FALLBACK_SECTIONS = []
const FALLBACK_SUBJECTS = []
const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

export const STORAGE_KEY = 'campus-online-classes'
export const ONLINE_CLASSES_UPDATED_EVENT = 'schoolerp-online-classes-updated'
export const COLLECTION = 'online-classes'

export const MEETING_PLATFORMS = [
    'Google Meet',
    'Zoom',
    'Microsoft Teams',
    'Cisco Webex',
]

export const ONLINE_CLASS_STATUSES = ['Scheduled', 'Completed']

export const statusBadgeColor = {
    Scheduled: 'bg-[#2196F333] text-[#2196F3]',
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
}

let apiMemory = null
let loaded = false

const emitUpdated = () => {
    try {
        window.dispatchEvent(new CustomEvent(ONLINE_CLASSES_UPDATED_EVENT))
    } catch {
        /* ignore */
    }
}

const purgeBrowserCopies = () => {
    try {
        localStorage.removeItem(STORAGE_KEY)
        sessionStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

const cleanList = (rows) => (Array.isArray(rows) ? rows.map(stripAcademicsMeta) : [])

export const normalizeRecord = (raw) => {
    const id = String(raw?.id || raw?.onlineClassId || '').trim()
    return {
        id,
        onlineClassId: String(raw?.onlineClassId || id).trim() || id,
        subject: String(raw?.subject || '').trim(),
        className: String(raw?.className || '').trim(),
        section: String(raw?.section || '').trim(),
        topic: String(raw?.topic || '').trim(),
        date: String(raw?.date || '').trim(),
        startTime: String(raw?.startTime || '').trim(),
        endTime: String(raw?.endTime || '').trim(),
        meetingPlatform: String(raw?.meetingPlatform || '').trim(),
        meetingLink: String(raw?.meetingLink || '').trim(),
        status: String(raw?.status || 'Scheduled').trim() || 'Scheduled',
        createdBy: String(raw?.createdBy || '').trim(),
        teacherEmail: String(raw?.teacherEmail || '').trim().toLowerCase(),
        teacherName: String(raw?.teacherName || '').trim(),
    }
}

const normalizeList = (rows) =>
    (Array.isArray(rows) ? rows : []).map(normalizeRecord).filter((item) => item.id)

export const getClasses = () => {
    const fromCatalog = getCatalogClasses().map((item) => String(item || '').trim()).filter(Boolean)
    if (fromCatalog.length) return [...new Set(fromCatalog)]
    return []
}

export const getSections = () => {
    const fromCatalog = getCatalogSections().map((item) => String(item || '').trim().toUpperCase()).filter(Boolean)
    if (fromCatalog.length) return [...new Set(fromCatalog)]
    return []
}

export const getSubjects = () => {
    const fromCatalog = getCatalogSubjects().map((item) => String(item || '').trim()).filter(Boolean)
    if (fromCatalog.length) return [...new Set(fromCatalog)]
    return []
}

export const CLASSES = liveArray(getClasses)
export const SECTIONS = liveArray(getSections)
export const SUBJECTS = liveArray(getSubjects)

export const subscribeOnlineClasses = (listener) => {
    const handler = () => listener()
    window.addEventListener(ONLINE_CLASSES_UPDATED_EVENT, handler)
    return () => window.removeEventListener(ONLINE_CLASSES_UPDATED_EVENT, handler)
}

export const hydrateOnlineClassesFromApi = async () => {
    if (!canUseAcademicsApi()) {
        loaded = true
        return false
    }
    try {
        const rows = await listAcademicsCollectionApi(COLLECTION)
        apiMemory = normalizeList(rows)
        loaded = true
        purgeBrowserCopies()
        emitUpdated()
        return true
    } catch (error) {
        apiMemory = []
        loaded = true
        emitUpdated()
        throw error
    }
}

export const getOnlineClasses = () => {
    if (canUseAcademicsApi()) {
        return Array.isArray(apiMemory) ? apiMemory.map((item) => ({ ...item })) : []
    }
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) {
            const parsed = JSON.parse(stored)
            if (Array.isArray(parsed)) return normalizeList(parsed)
        }
    } catch {
        /* ignore */
    }
    return []
}

/** @deprecated Prefer getOnlineClasses() */
export const ONLINE_CLASSES = []

const saveAll = async (records) => {
    const list = normalizeList(records)
    if (!canUseAcademicsApi()) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
        } catch {
            /* ignore */
        }
        emitUpdated()
        return list
    }
    if (!loaded) throw new Error(REPLACE_BLOCKED_MESSAGE)
    const previous = apiMemory
    apiMemory = list
    emitUpdated()
    try {
        const rows = await replaceAcademicsCollectionApi(COLLECTION, cleanList(list))
        apiMemory = normalizeList(rows)
        emitUpdated()
        return apiMemory.map((item) => ({ ...item }))
    } catch (error) {
        apiMemory = previous
        emitUpdated()
        throw error
    }
}

export const getOnlineClassById = (id) => {
    const key = String(id || '')
    return getOnlineClasses().find((item) => item.id === key || item.onlineClassId === key) ?? null
}

const nextId = (existing) => {
    const used = new Set(existing.map((item) => item.id))
    let index = existing.length + 1
    let candidate = `OC-${String(index).padStart(4, '0')}`
    while (used.has(candidate)) {
        index += 1
        candidate = `OC-${String(index).padStart(4, '0')}`
    }
    return candidate
}

export const formatOnlineClassDate = (date) => {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return ''
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}-${month}-${year}`
}

export const getOnlineClassValidationError = (values) => {
    if (!String(values?.subject || '').trim()) return 'Subject is required.'
    if (!String(values?.className || '').trim()) return 'Class is required.'
    if (!String(values?.section || '').trim()) return 'Section is required.'
    if (!String(values?.topic || '').trim()) return 'Topic is required.'
    if (!String(values?.date || '').trim()) return 'Date is required.'
    if (!String(values?.startTime || '').trim()) return 'Start time is required.'
    if (!String(values?.endTime || '').trim()) return 'End time is required.'
    if (!String(values?.meetingPlatform || '').trim()) return 'Meeting platform is required.'
    if (!String(values?.meetingLink || '').trim()) return 'Meeting link is required.'
    return ''
}

/** Creates an online class. Resolves with the saved record; rejects on failure. */
export const addOnlineClass = async (payload, meta = {}) => {
    if (canUseAcademicsApi() && !loaded) {
        await hydrateOnlineClassesFromApi()
    }
    const existing = getOnlineClasses()
    const id = nextId(existing)
    const record = normalizeRecord({
        ...payload,
        id,
        onlineClassId: id,
        status: payload?.status || 'Scheduled',
        createdBy: meta.createdBy || '',
        teacherEmail: meta.teacherEmail || '',
        teacherName: meta.teacherName || '',
    })
    const list = await saveAll([record, ...existing])
    return list.find((item) => item.id === id) ?? record
}

export const deleteOnlineClass = async (id) => {
    if (canUseAcademicsApi() && !loaded) {
        await hydrateOnlineClassesFromApi()
    }
    const key = String(id || '')
    return saveAll(getOnlineClasses().filter((item) => item.id !== key && item.onlineClassId !== key))
}
