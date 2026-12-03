const STATUS_LABELS = {
    P: 'Present',
    A: 'Absent',
    H: 'Holiday',
    HD: 'Half day',
    L: 'Leave',
    OD: 'On duty',
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const isStudentRecordId = (value) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ''))

export const attendanceStatusLabel = (code) => STATUS_LABELS[code] || code || '—'

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

/** Day codes stay on the date key. `|fn` and `|an` carry the morning and afternoon words. */
export function splitAttendanceCalendar(payload) {
    const days = {}
    const sessions = {}
    Object.entries(payload || {}).forEach(([key, value]) => {
        const [day, half] = String(key).split('|')
        if (DATE_KEY.test(day) && (half === 'fn' || half === 'an')) {
            sessions[day] = sessions[day] || {}
            sessions[day][half] = value
            return
        }
        if (DATE_KEY.test(key)) days[key] = value
    })
    return { days, sessions }
}

export function sessionDayLabel(code, sessions) {
    const morning = sessions?.fn
    const afternoon = sessions?.an
    if (morning && afternoon) return `${morning} / ${afternoon}`
    return attendanceStatusLabel(code)
}

export function summarizeAttendanceMonth(dayMap) {
    const counts = { P: 0, A: 0, H: 0, HD: 0, L: 0, OD: 0 }
    Object.entries(dayMap || {}).forEach(([key, code]) => {
        if (!DATE_KEY.test(key)) return
        if (counts[code] != null) counts[code] += 1
    })
    const working = counts.P + counts.A + counts.HD
    const attended = counts.P + counts.HD * 0.5
    const percentage = working ? Math.round((attended / working) * 1000) / 10 : null
    return {
        working,
        present: counts.P,
        absent: counts.A,
        holiday: counts.H,
        percentage,
    }
}

export function recentAttendanceDays(dayMap, sessions = {}, limit = 5) {
    return Object.entries(dayMap || {})
        .filter(([iso]) => DATE_KEY.test(iso))
        .sort(([left], [right]) => right.localeCompare(left))
        .slice(0, limit)
        .map(([iso, code]) => ({
            iso,
            code,
            label: sessionDayLabel(code, sessions[iso]),
            dateLabel: formatIsoDate(iso),
        }))
}

export function attendanceReportRows(dayMap, sessions = {}) {
    return Object.entries(dayMap || {})
        .filter(([iso]) => DATE_KEY.test(iso))
        .sort(([left], [right]) => right.localeCompare(left))
        .map(([iso, code]) => {
            const [year, month, day] = iso.split('-').map(Number)
            const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()] || ''
            return {
                iso,
                dateLabel: formatIsoDate(iso),
                weekday,
                code,
                label: sessionDayLabel(code, sessions[iso]),
            }
        })
}

function formatIsoDate(iso) {
    const [year, month, day] = String(iso).split('-')
    if (!year || !month || !day) return iso
    return `${day}-${month}-${year}`
}
