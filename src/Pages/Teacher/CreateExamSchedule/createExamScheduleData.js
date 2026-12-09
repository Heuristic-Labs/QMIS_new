import { CLASSES, SECTIONS, SUBJECTS } from '../AssignedClass/assignedClassData'
import {
    canUseExamsApi,
    createExamApi,
    listExamsApi,
    mapExamFromApi,
    submitExamApi,
} from '../../../services/examsApi'
import { mapExamApiToTimetableRecord } from '../../Principal/ExaminationTimetable/examinationTimetableData'

export const APPROVAL_STATUSES = ['Approved', 'Pending', 'Rejected']

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const approvalBadgeColor = {
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
}

const STORAGE_KEY = 'teacher-exam-schedules'

const SUBJECT_COLOR_PALETTE = [
    'bg-emerald-50 text-emerald-700',
    'bg-purple-50 text-purple-700',
    'bg-amber-50 text-amber-700',
    'bg-teal-50 text-teal-700',
    'bg-orange-50 text-orange-700',
    'bg-rose-50 text-rose-700',
    'bg-sky-50 text-sky-700',
    'bg-blue-50 text-blue-700',
    'bg-fuchsia-50 text-fuchsia-700',
    'bg-indigo-50 text-indigo-700',
]

export const formatDate = (date) => {
    if (!date) return ''
    const d = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(d.getTime())) return typeof date === 'string' ? date : ''
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}-${month}-${year}`
}

const formatDisplayDate = (dateStr) => {
    if (!dateStr) return ''
    const parts = dateStr.split('-')
    if (parts.length !== 3) return dateStr
    return `${parts[0]}/${parts[1]}/${parts[2]}`
}

const getSubjectColor = (subject, colorMap = {}) => {
    if (colorMap[subject]) return colorMap[subject]
    let hash = 0
    for (let i = 0; i < subject.length; i += 1) {
        hash = subject.charCodeAt(i) + ((hash << 5) - hash)
    }
    return SUBJECT_COLOR_PALETTE[Math.abs(hash) % SUBJECT_COLOR_PALETTE.length]
}

export const buildTimetableFromSubjects = (subjects = []) => {
    if (!subjects.length) {
        return { days: [], timeSlots: [], schedule: {}, subjectColors: {} }
    }

    const dayOrder = [...DAYS, 'Sunday']
    const days = [...new Set(subjects.map((item) => item.day).filter(Boolean))].sort(
        (a, b) => dayOrder.indexOf(a) - dayOrder.indexOf(b),
    )

    const slotMap = new Map()
    subjects.forEach((item) => {
        if (!item.startTime || !item.endTime) return
        const label = `${item.startTime} - ${item.endTime}`
        if (!slotMap.has(label)) {
            slotMap.set(label, {
                time: `${item.startTime} -\n${item.endTime}`,
                label,
            })
        }
    })

    const timeSlots = Array.from(slotMap.values())
    const schedule = {}
    const subjectColors = {}

    subjects.forEach((item) => {
        if (!item.day || !item.startTime || !item.endTime || !item.subject) return
        const label = `${item.startTime} - ${item.endTime}`
        if (!schedule[label]) schedule[label] = {}
        schedule[label][item.day] = {
            subject: item.subject,
            date: formatDisplayDate(item.examDate),
        }
        subjectColors[item.subject] = getSubjectColor(item.subject, subjectColors)
    })

    return { days, timeSlots, schedule, subjectColors }
}

const withTimetable = (record) => ({
    ...record,
    timetable: buildTimetableFromSubjects(record.subjects ?? []),
})

const toIsoDate = (value) => {
    if (!value) return null
    if (typeof value === 'string') {
        // dd-mm-yyyy from teacher form
        const parts = value.split(/[-/]/)
        if (parts.length === 3 && parts[0].length <= 2) {
            const [d, m, y] = parts
            return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
        }
        return value.slice(0, 10)
    }
    const year = value.getFullYear()
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const day = String(value.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
}

const mapCampusExamToSchedule = (exam) => {
    const mapped = mapExamApiToTimetableRecord(exam)
    const subjects = Array.isArray(mapped.timelines)
        ? mapped.timelines.map((row) => ({
            subject: row.subject || '',
            examDate: row.examDate || '',
            startTime: row.startTime || '',
            endTime: row.endTime || '',
            day: row.day || '',
            duration: '',
        }))
        : []
    return withTimetable({
        id: mapped.id,
        examId: mapped.id,
        examName: mapped.examName,
        className: mapped.className,
        section: mapped.section,
        classLabel: mapped.section ? `${mapped.className} - ${mapped.section}` : mapped.className,
        startDate: mapped.startDate,
        endDate: mapped.endDate,
        teacherName: mapped.teacherName || '—',
        submittedDate: '',
        approvalStatus: mapped.approvalStatus,
        subjects,
        source: 'api',
    })
}

let apiMemorySchedules = null

export const saveExamSchedules = (schedules) => {
    apiMemorySchedules = Array.isArray(schedules) ? schedules : []
    try {
        localStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

export const getExamSchedules = () => {
    if (!Array.isArray(apiMemorySchedules)) return []
    return apiMemorySchedules.map((item) =>
        item.timetable ? { ...item } : withTimetable(item),
    )
}

/** Prefer campus GET /exams; empty when the DB has none. Never seeds demo exams. */
export async function hydrateExamSchedulesFromApi() {
    if (!canUseExamsApi()) {
        apiMemorySchedules = []
        return []
    }
    const rows = await listExamsApi()
    const mapped = (Array.isArray(rows) ? rows : []).map((row) => mapCampusExamToSchedule({
        ...mapExamFromApi(row),
        ...row,
        timelines: row.timelines || [],
        section: row.section || '',
        teacherName: row.teacherName || '',
    }))
    saveExamSchedules(mapped)
    return mapped
}

export const addExamSchedule = async (payload) => {
    const subjects = (payload.subjects || []).map(({ subject, examDate, startTime, endTime, day, duration }) => ({
        subject,
        examDate,
        startTime,
        endTime,
        day,
        duration,
    }))
    const timelines = subjects
        .filter((row) => row.day && row.subject && row.startTime && row.endTime)
        .map((row) => ({
            day: row.day,
            subject: row.subject,
            examDate: toIsoDate(row.examDate) || '',
            startTime: row.startTime,
            endTime: row.endTime,
        }))

    if (canUseExamsApi()) {
        // Official exam create/submit requires exams.write (Principal/Coordinator). Teachers
        // keep a read-only schedule view; do not pretend a local draft is campus-approved.
        let created
        try {
            created = await createExamApi({
                name: payload.examName,
                examType: 'MIDTERM',
                className: String(payload.className || '').startsWith('Grade')
                    ? payload.className
                    : `Grade ${payload.className}`,
                section: payload.section || '',
                teacherName: payload.teacherName || '',
                startDate: toIsoDate(payload.examDate),
                endDate: toIsoDate(payload.endDate),
                timelines,
            })
        } catch (err) {
            const message = String(err?.message || '')
            if (/403|forbidden|permission|not allowed/i.test(message)) {
                throw new Error(
                    'You do not have permission to create an examination timetable.',
                )
            }
            throw err
        }
        if (created?.id) {
            try {
                await submitExamApi(created.id)
            } catch (err) {
                const message = String(err?.message || '')
                if (/403|forbidden|permission|not allowed/i.test(message)) {
                    throw new Error(
                        'Exam was created but could not be submitted for Director approval. A Principal or Coordinator must submit it.',
                    )
                }
                /* create succeeded; leave draft for staff with exams.write */
            }
        }
        const record = mapCampusExamToSchedule({
            ...created,
            timelines,
            section: payload.section || '',
            teacherName: payload.teacherName || '',
        })
        const next = [...getExamSchedules().filter((item) => item.id !== record.id), record]
        saveExamSchedules(next)
        return record
    }

    const list = getExamSchedules()
    const maxId = list.reduce((max, item) => {
        const num = parseInt(String(item.examId).replace('EXM-', ''), 10)
        return Number.isNaN(num) ? max : Math.max(max, num)
    }, 1000)
    const id = `EXM-${maxId + 1}`
    const record = withTimetable({
        id,
        examId: id,
        examName: payload.examName,
        className: payload.className,
        section: payload.section,
        classLabel: `${payload.className} - ${payload.section}`,
        startDate: payload.examDate,
        endDate: payload.endDate,
        teacherName: payload.teacherName,
        submittedDate: formatDate(new Date()),
        approvalStatus: 'Pending',
        subjects,
    })
    saveExamSchedules([...list, record])
    return record
}

export const getExamScheduleById = (id) =>
    getExamSchedules().find((item) => item.id === id) ?? null

export { CLASSES, SECTIONS, SUBJECTS }
