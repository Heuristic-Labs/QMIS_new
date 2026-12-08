import { useEffect, useState } from 'react'
import { isApiAttendanceEnabled } from '../../../services/apiClient'
import { studentAttendanceCalendarApi } from '../../../services/attendanceApi'
import { isStudentRecordId, splitAttendanceCalendar, summarizeAttendanceMonth } from './studentAttendanceMonth'

/**
 * Current-month attendance summary for the active student/parent child.
 * Returns null percentage when API is off or the month has no working days.
 */
export function useStudentAttendanceSummary(studentId, when = new Date()) {
    const apiMode = isApiAttendanceEnabled()
    const year = when instanceof Date ? when.getFullYear() : Number(when?.year)
    const month = when instanceof Date ? when.getMonth() + 1 : Number(when?.month)
    const [summary, setSummary] = useState({
        loading: Boolean(apiMode),
        error: '',
        working: 0,
        present: 0,
        absent: 0,
        percentage: null,
    })

    useEffect(() => {
        if (!apiMode) {
            setSummary({ loading: false, error: '', working: 0, present: 0, absent: 0, percentage: null })
            return undefined
        }
        if (!isStudentRecordId(studentId) || !year || !month) {
            setSummary({
                loading: false,
                error: 'Your student profile is not linked yet.',
                working: 0,
                present: 0,
                absent: 0,
                percentage: null,
            })
            return undefined
        }
        let cancelled = false
        setSummary((prev) => ({ ...prev, loading: true, error: '' }))
        studentAttendanceCalendarApi(studentId, year, month)
            .then((rows) => {
                if (cancelled) return
                const parsed = splitAttendanceCalendar(rows && typeof rows === 'object' ? rows : {})
                const next = summarizeAttendanceMonth(parsed.days)
                setSummary({
                    loading: false,
                    error: '',
                    working: next.working,
                    present: next.present,
                    absent: next.absent,
                    percentage: next.percentage,
                })
            })
            .catch((error) => {
                if (cancelled) return
                setSummary({
                    loading: false,
                    error: error?.message || 'Attendance could not be loaded.',
                    working: 0,
                    present: 0,
                    absent: 0,
                    percentage: null,
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, studentId, year, month])

    return { apiMode, ...summary }
}
