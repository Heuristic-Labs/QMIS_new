import {
    createAcademicsCollectionStore,
    nextPrefixedId,
} from '../../services/academicsCollectionStore'

export const EXAM_HALL_DUTIES_UPDATED_EVENT = 'schoolerp-exam-hall-duties-updated'
export const COLLECTION = 'exam-hall-duties'

/** Fail-closed: never invent demo duties when the API is empty or offline. */
export const DEFAULT_EXAM_HALL_DUTIES = []

const normalizeRecord = (raw) => {
    const id = String(raw?.id || raw?.dutyId || '').trim()
    return {
        id,
        dutyId: String(raw?.dutyId || id).trim() || id,
        teacherName: String(raw?.teacherName || raw?.teacher || '').trim(),
        teacherEmail: String(raw?.teacherEmail || raw?.email || '').trim(),
        employeeId: String(raw?.employeeId || raw?.teacherId || '').trim(),
        examId: String(raw?.examId || '').trim(),
        examName: String(raw?.examName || '').trim(),
        subject: String(raw?.subject || '').trim(),
        className: String(raw?.className || '').trim(),
        section: String(raw?.section || '').trim(),
        examDate: String(raw?.examDate || raw?.date || '').trim(),
        hallNumber: String(raw?.hallNumber || raw?.hall || '').trim(),
        buildingName: String(raw?.buildingName || '').trim(),
        floorNumber: String(raw?.floorNumber || '').trim(),
        reportingTime: String(raw?.reportingTime || '').trim(),
        examStartTime: String(raw?.examStartTime || raw?.startTime || '').trim(),
        examEndTime: String(raw?.examEndTime || raw?.endTime || '').trim(),
        session: String(raw?.session || '').trim(),
        assignedBy: String(raw?.assignedBy || '').trim(),
        createdAt: String(raw?.createdAt || raw?._createdAt || '').trim(),
    }
}

const store = createAcademicsCollectionStore({
    collection: COLLECTION,
    storageKey: 'schoolerp-exam-hall-duties-v1',
    eventName: EXAM_HALL_DUTIES_UPDATED_EVENT,
    normalize: normalizeRecord,
    offlineFallback: () => [],
})

export const hydrateExamHallDutiesFromApi = store.hydrate
export const clearExamHallDutiesMemory = store.clearMemory
export const getExamHallDuties = () => store.getAll()
export const saveExamHallDuties = (records) => store.saveAll(records)

export const getExamHallDutyById = (id) => {
    const key = String(id || '')
    return getExamHallDuties().find((item) => item.id === key || item.dutyId === key) ?? null
}

export const addExamHallDuty = async (values, meta = {}) => {
    await store.ensureHydrated()
    const existing = getExamHallDuties()
    const dutyId = nextPrefixedId(existing, 'EHD', 1001)
    const record = normalizeRecord({
        ...values,
        id: dutyId,
        dutyId,
        assignedBy: meta.assignedBy || values.assignedBy || '',
        createdAt: new Date().toISOString(),
    })
    await saveExamHallDuties([record, ...existing])
    return record
}

export const deleteExamHallDuty = async (id) => {
    await store.ensureHydrated()
    const key = String(id || '')
    await saveExamHallDuties(
        getExamHallDuties().filter((item) => item.id !== key && item.dutyId !== key),
    )
}

export const filterExamHallDuties = (items, filters = {}) => {
    const search = String(filters.search || '').trim().toLowerCase()
    const subject = String(filters.subject || '').trim()
    const from = filters.fromDate ? new Date(filters.fromDate) : null
    const to = filters.toDate ? new Date(filters.toDate) : null

    return (items || []).filter((item) => {
        if (subject && item.subject !== subject) return false
        if (search) {
            const hay = `${item.dutyId} ${item.examName} ${item.hallNumber} ${item.teacherName} ${item.teacherEmail} ${item.employeeId}`.toLowerCase()
            if (!hay.includes(search)) return false
        }
        if (from || to) {
            const raw = String(item.examDate || '')
            let parsed = null
            if (/^\d{4}-\d{2}-\d{2}/.test(raw)) parsed = new Date(raw)
            else if (/^\d{2}-\d{2}-\d{4}/.test(raw)) {
                const [dd, mm, yyyy] = raw.split('-')
                parsed = new Date(`${yyyy}-${mm}-${dd}`)
            }
            if (parsed && !Number.isNaN(parsed.getTime())) {
                if (from) {
                    const start = new Date(from)
                    start.setHours(0, 0, 0, 0)
                    if (parsed < start) return false
                }
                if (to) {
                    const end = new Date(to)
                    end.setHours(23, 59, 59, 999)
                    if (parsed > end) return false
                }
            }
        }
        return true
    })
}

export const getDutySubjectOptions = (items) =>
    [...new Set((items || []).map((row) => String(row.subject || '').trim()).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b))
