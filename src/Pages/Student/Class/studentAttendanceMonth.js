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

export function summarizeAttendanceMonth(dayMap) {
    const counts = { P: 0, A: 0, H: 0, HD: 0, L: 0, OD: 0 }
    Object.values(dayMap || {}).forEach((code) => {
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

export function recentAttendanceDays(dayMap, limit = 5) {
    return Object.entries(dayMap || {})
        .sort(([left], [right]) => right.localeCompare(left))
        .slice(0, limit)
        .map(([iso, code]) => ({
            iso,
            code,
            label: attendanceStatusLabel(code),
            dateLabel: formatIsoDate(iso),
        }))
}

export function attendanceReportRows(dayMap) {
    return Object.entries(dayMap || {})
        .sort(([left], [right]) => right.localeCompare(left))
        .map(([iso, code]) => {
            const [year, month, day] = iso.split('-').map(Number)
            const weekday = WEEKDAYS[new Date(year, month - 1, day).getDay()] || ''
            return {
                iso,
                dateLabel: formatIsoDate(iso),
                weekday,
                code,
                label: attendanceStatusLabel(code),
            }
        })
}

function formatIsoDate(iso) {
    const [year, month, day] = String(iso).split('-')
    if (!year || !month || !day) return iso
    return `${day}-${month}-${year}`
}
