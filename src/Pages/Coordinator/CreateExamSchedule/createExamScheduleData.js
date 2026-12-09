import { CLASSES, SECTIONS, SUBJECTS } from '../AssignedClass/assignedClassData'
import { canUseExamsApi, listExamsApi } from '../../../services/examsApi'
import { mapExamApiToTimetableRecord } from '../../Principal/ExaminationTimetable/examinationTimetableData'

export const APPROVAL_STATUSES = ['Approved', 'Pending', 'Rejected']

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const approvalBadgeColor = {
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Rejected: 'bg-[#FF000033] text-[#FF0000]',
}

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

let apiMemory = null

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
    const parts = String(dateStr).split(/[-/]/)
    if (parts.length !== 3) return dateStr
    if (parts[0].length === 4) return `${parts[2]}/${parts[1]}/${parts[0]}`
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

const withTimetable = (record) => {
    const subjects = Array.isArray(record.subjects)
        ? record.subjects
        : (Array.isArray(record.timelines) ? record.timelines : []).map((row) => ({
            subject: row.subject,
            examDate: row.examDate,
            startTime: row.startTime,
            endTime: row.endTime,
            day: row.day,
            duration: row.duration || '',
        }))
    return {
        ...record,
        examId: record.examId || record.id,
        subjects,
        timetable: buildTimetableFromSubjects(subjects),
    }
}

const mapApiRow = (exam) => {
    const mapped = mapExamApiToTimetableRecord(exam)
    return withTimetable({
        ...mapped,
        examId: mapped.id,
        classLabel: mapped.classSection || mapped.className,
        subjects: mapped.timelines,
    })
}

export const hydrateExamSchedulesFromApi = async () => {
    if (!canUseExamsApi()) {
        apiMemory = []
        return []
    }
    const rows = await listExamsApi()
    apiMemory = (Array.isArray(rows) ? rows : []).map(mapApiRow)
    return apiMemory.map((row) => ({ ...row }))
}

export const saveExamSchedules = (schedules) => {
    apiMemory = Array.isArray(schedules) ? schedules.map((row) => withTimetable(row)) : []
}

/** Campus exams only. Empty until hydrate; never seeds demo rows. */
export const getExamSchedules = () => {
    if (!Array.isArray(apiMemory)) return []
    return apiMemory.map((item) => (item.timetable ? { ...item } : withTimetable(item)))
}

export const addExamSchedule = () => {
    throw new Error('Create exam schedules through the campus Examination Timetable API.')
}

export const getExamScheduleById = (id) =>
    getExamSchedules().find((item) => item.id === id || item.examId === id) ?? null

export { CLASSES, SECTIONS, SUBJECTS }
