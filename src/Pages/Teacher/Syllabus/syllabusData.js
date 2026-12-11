import { CLASSES, SECTIONS, SUBJECTS } from '../AssignedClass/assignedClassData'
import {
    createAcademicsCollectionStore,
    nextPrefixedId,
} from '../../../services/academicsCollectionStore'

export { CLASSES, SECTIONS, SUBJECTS }

export const COMPLETION_STATUSES = ['Completed', 'In-Process', 'Pending']

export const statusBadgeColor = {
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
    'In-Process': 'bg-[#2196F333] text-[#2196F3]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
}

export const ROUTE_BASE = '/teacher/class/syllabus'
export const SYLLABUS_UPDATED_EVENT = 'schoolerp-syllabus-updated'

const formatDisplayDate = (value) => {
    if (!value) return '—'
    const raw = String(value).trim()
    if (!raw || raw === '—') return '—'
    if (/^\d{2}-\d{2}-\d{4}$/.test(raw)) return raw
    const iso = raw.slice(0, 10)
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
    if (!match) return raw
    return `${match[3]}-${match[2]}-${match[1]}`
}

const todayDisplay = () => {
    const now = new Date()
    const day = String(now.getDate()).padStart(2, '0')
    const month = String(now.getMonth() + 1).padStart(2, '0')
    return `${day}-${month}-${now.getFullYear()}`
}

const normalizeRecord = (raw) => {
    const id = String(raw?.id || raw?.syllabusId || '').trim()
    return {
        id,
        syllabusId: String(raw?.syllabusId || id).trim() || id,
        subject: String(raw?.subject || '').trim(),
        className: String(raw?.className || '').trim(),
        section: String(raw?.section || '').trim(),
        chapterName: String(raw?.chapterName || raw?.title || '').trim(),
        syllabusDescription: String(raw?.syllabusDescription || raw?.description || '').trim(),
        targetCompletionDate: formatDisplayDate(raw?.targetCompletionDate || raw?.targetDate),
        actualCompletionDate: formatDisplayDate(raw?.actualCompletionDate || ''),
        uploadDate: formatDisplayDate(raw?.uploadDate || raw?.createdAt || ''),
        uploadedBy: String(raw?.uploadedBy || raw?.createdBy || '').trim(),
        completionStatus: String(raw?.completionStatus || raw?.status || 'Pending').trim() || 'Pending',
        createdBy: String(raw?.createdBy || '').trim(),
        createdAt: String(raw?.createdAt || '').trim(),
    }
}

const store = createAcademicsCollectionStore({
    collection: 'syllabus',
    storageKey: 'teacher-class-syllabus',
    eventName: SYLLABUS_UPDATED_EVENT,
    normalize: normalizeRecord,
    offlineFallback: () => [],
})

export const hydrateSyllabusFromApi = store.hydrate
export const clearSyllabusMemory = store.clearMemory

export const getSyllabusList = () => store.getAll()

/** @deprecated Prefer getSyllabusList — kept for older imports. */
export const SYLLABUS_LIST = []

export const saveSyllabusList = (records) => store.saveAll(records)

export const getSyllabusById = (id) => {
    const key = String(id || '')
    return getSyllabusList().find((item) => item.id === key || item.syllabusId === key) ?? null
}

export const addSyllabus = async (values, meta = {}) => {
    await store.ensureHydrated()
    const existing = getSyllabusList()
    const syllabusId = nextPrefixedId(existing, 'SYL', 1001)
    const record = normalizeRecord({
        ...values,
        id: syllabusId,
        syllabusId,
        uploadDate: values?.uploadDate || todayDisplay(),
        actualCompletionDate: values?.actualCompletionDate || '—',
        completionStatus: values?.completionStatus || 'Pending',
        uploadedBy: meta.createdBy || values?.uploadedBy || '',
        createdBy: meta.createdBy || '',
        createdAt: new Date().toISOString(),
    })
    await saveSyllabusList([record, ...existing])
    return record
}

export const updateSyllabusStatus = async (id, completionStatus) => {
    await store.ensureHydrated()
    const key = String(id || '')
    const list = getSyllabusList()
    const index = list.findIndex((item) => item.id === key || item.syllabusId === key)
    if (index < 0) return null
    const existing = list[index]
    const nextStatus = String(completionStatus || existing.completionStatus).trim() || 'Pending'
    const record = normalizeRecord({
        ...existing,
        completionStatus: nextStatus,
        actualCompletionDate: nextStatus === 'Completed' ? todayDisplay() : existing.actualCompletionDate,
    })
    const next = [...list]
    next[index] = record
    await saveSyllabusList(next)
    return record
}

export const filterSyllabus = (items, filters = {}) =>
    items.filter((item) => {
        const search = String(filters.search || '').trim().toLowerCase()
        const matchesSearch =
            !search ||
            item.syllabusId?.toLowerCase().includes(search) ||
            item.chapterName?.toLowerCase().includes(search) ||
            item.syllabusDescription?.toLowerCase().includes(search) ||
            item.subject?.toLowerCase().includes(search)

        const matchesSubject = !filters.subject || item.subject === filters.subject
        const matchesClass = !filters.className || item.className === filters.className
        const matchesSection = !filters.section || item.section === filters.section
        const matchesStatus = !filters.completionStatus || item.completionStatus === filters.completionStatus

        return matchesSearch && matchesSubject && matchesClass && matchesSection && matchesStatus
    })

export const syllabusRouteBaseFromPath = (pathname = '') => {
    if (String(pathname).startsWith('/coordinator')) return '/coordinator/class/syllabus'
    return ROUTE_BASE
}
