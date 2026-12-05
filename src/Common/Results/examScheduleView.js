/** Exam schedule rows for the student / parent portal (no React, so it can be tested in Node). */

/** "Grade 7", "7", "Class 7-A" and "VII" style labels compare by their grade. */
const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12 }

export const classKeyOf = (value) => {
    const text = String(value || '').trim().toLowerCase().replace(/^(grade|class)\s+/, '')
    const head = text.split(/[\s-]/)[0]
    if (/^\d{1,2}$/.test(head)) return String(Number(head))
    if (ROMAN[head]) return String(ROMAN[head])
    return head
}

const parseDate = (value) => {
    const text = String(value || '')
    let match = text.match(/^(\d{4})-(\d{2})-(\d{2})/)
    if (match) return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    match = text.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/)
    if (match) return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]))
    return null
}

export const inDateRange = (value, from, to) => {
    if (!from && !to) return true
    const date = parseDate(value)
    if (!date) return false
    const start = from ? new Date(from.getFullYear(), from.getMonth(), from.getDate()) : null
    const end = to ? new Date(to.getFullYear(), to.getMonth(), to.getDate()) : null
    return (!start || date >= start) && (!end || date <= end)
}

/** Director-approved exams for one child's class. */
export const filterPortalExams = (records, { className, section, search, fromDate, toDate } = {}) => {
    const key = classKeyOf(className)
    const query = String(search || '').trim().toLowerCase()
    return (Array.isArray(records) ? records : []).filter((record) => {
        const approval = String(record.approvalStatus || record.status || '').toLowerCase()
        if (approval !== 'approved' && approval !== 'published') return false
        if (key && classKeyOf(record.className) !== key) return false
        const sectionKey = String(section || '').trim()
        const sectionIsReal = sectionKey && sectionKey !== '—' && sectionKey !== '-'
        if (sectionIsReal && record.section && String(record.section).toLowerCase() !== sectionKey.toLowerCase()) return false
        if (!inDateRange(record.startDate, fromDate, toDate)) return false
        if (query) {
            const haystack = `${record.examId || record.id || ''} ${record.examName || record.name || ''} ${record.teacherName || ''}`.toLowerCase()
            if (!haystack.includes(query)) return false
        }
        return true
    })
}

/**
 * Build the grid the ExamTimeTable modal expects from campus timeline rows.
 * Timeline shape: { day, subject, examDate, startTime, endTime }
 */
export const buildPortalTimetable = (timelines = []) => {
    const rows = (Array.isArray(timelines) ? timelines : []).filter(
        (row) => row && row.day && row.subject && row.startTime && row.endTime,
    )
    if (!rows.length) {
        return { days: [], timeSlots: [], schedule: {} }
    }

    const days = [...new Set(rows.map((row) => row.day))]
    const slotMap = new Map()
    rows.forEach((row) => {
        const label = `${row.startTime} - ${row.endTime}`
        if (!slotMap.has(label)) {
            slotMap.set(label, {
                label,
                time: `${row.startTime} -\n${row.endTime}`,
            })
        }
    })
    const timeSlots = [...slotMap.values()]
    const schedule = {}
    rows.forEach((row) => {
        const label = `${row.startTime} - ${row.endTime}`
        if (!schedule[label]) schedule[label] = {}
        schedule[label][row.day] = {
            subject: row.subject,
            date: row.examDate || row.date || '—',
        }
    })
    return { days, timeSlots, schedule }
}

const classLabelOf = (exam) => {
    const className = exam.className || ''
    const section = String(exam.section || '').trim()
    if (!section || /^all(\s+sections)?$/i.test(section)) {
        return className ? `${className} · All sections` : '—'
    }
    return `${className} - ${section}`
}

/** Approved server exams for the active child's class, earliest first. */
export const examRowsForStudent = (exams, studentClass) => {
    const key = classKeyOf(studentClass)
    return (Array.isArray(exams) ? exams : [])
        .filter((exam) => {
            const status = String(exam.approvalStatus || exam.status || '').toLowerCase()
            return status === 'approved' || status === 'published'
        })
        .filter((exam) => !key || classKeyOf(exam.className) === key)
        .map((exam) => {
            const timelines = Array.isArray(exam.timelines) ? exam.timelines : []
            return {
                id: exam.id,
                examId: exam.id,
                examName: exam.name || exam.examName || '',
                examType: exam.examType,
                examTypeName: exam.examTypeName || '',
                className: exam.className,
                section: exam.section || '',
                classLabel: classLabelOf(exam),
                teacherName: exam.teacherName || '',
                academicYear: exam.academicYear || '',
                startDate: exam.startDate,
                endDate: exam.endDate,
                approvalStatus: exam.approvalStatus || exam.status || '',
                timelines,
                timetable: buildPortalTimetable(timelines),
            }
        })
        .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
}
