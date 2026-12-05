import React, { useEffect, useMemo, useState } from 'react'
import { CalendarRange, CircleCheck, XCircle } from 'lucide-react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { studentAttendanceCalendarApi } from '../../../../services/attendanceApi'

const STATUS_LABEL = {
    P: 'Present',
    A: 'Absent',
    H: 'Holiday',
    HD: 'Half Day',
    L: 'Leave',
}

const StudentAttendanceDetails = ({ studentId }) => {
    const [selectMonth, setSelectMonth] = useState(new Date())
    const [calendar, setCalendar] = useState({})
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!studentId) return undefined
        let cancelled = false
        const year = selectMonth.getFullYear()
        const month = selectMonth.getMonth() + 1
        setLoading(true)
        setError('')
        studentAttendanceCalendarApi(studentId, year, month)
            .then((data) => {
                if (!cancelled) setCalendar(data && typeof data === 'object' ? data : {})
            })
            .catch((err) => {
                if (!cancelled) {
                    setCalendar({})
                    setError(err?.message || 'Attendance could not be loaded.')
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [studentId, selectMonth])

    const stats = useMemo(() => {
        const entries = Object.entries(calendar || {})
        let present = 0
        let absent = 0
        let leave = 0
        let half = 0
        entries.forEach(([, code]) => {
            const c = String(code || '').toUpperCase()
            if (c === 'P') present += 1
            else if (c === 'A') absent += 1
            else if (c === 'L') leave += 1
            else if (c === 'HD') half += 1
        })
        const marked = present + absent + leave + half
        const percentage = marked ? Math.round(((present + half * 0.5) / marked) * 1000) / 10 : null
        return { present, absent, leave, half, marked, percentage }
    }, [calendar])

    const recentRows = useMemo(() => {
        return Object.entries(calendar || {})
            .map(([day, code]) => ({
                day: Number(day),
                code: String(code || '').toUpperCase(),
            }))
            .filter((row) => Number.isFinite(row.day) && row.code && row.code !== 'H')
            .sort((a, b) => b.day - a.day)
            .slice(0, 12)
    }, [calendar])

    return (
        <div className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end'>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-sm font-medium text-slate-500'>Month</label>
                        <DatePicker
                            selected={selectMonth}
                            onChange={(date) => date && setSelectMonth(date)}
                            showMonthYearPicker
                            dateFormat='MMMM yyyy'
                            className='w-full rounded-lg border border-slate-200 px-3 py-2 text-sm'
                        />
                    </div>
                    <div className='p-3 rounded-xl bg-slate-50 border border-slate-100'>
                        <span className='text-xs uppercase text-slate-500 font-semibold'>Attendance %</span>
                        <p className='text-xl font-bold text-slate-900 mt-1'>
                            {stats.percentage == null ? '—' : `${stats.percentage}%`}
                        </p>
                    </div>
                    <div className='p-3 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center gap-2'>
                        <CircleCheck className='text-emerald-600' size={18} />
                        <div>
                            <span className='text-xs uppercase text-emerald-700 font-semibold'>Present</span>
                            <p className='text-lg font-bold text-emerald-800'>{stats.present}</p>
                        </div>
                    </div>
                    <div className='p-3 rounded-xl bg-rose-50 border border-rose-100 flex items-center gap-2'>
                        <XCircle className='text-rose-600' size={18} />
                        <div>
                            <span className='text-xs uppercase text-rose-700 font-semibold'>Absent</span>
                            <p className='text-lg font-bold text-rose-800'>{stats.absent}</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex items-center gap-2 mb-3'>
                    <CalendarRange className='text-[#515DEF]' size={18} />
                    <h3 className='text-sm font-bold text-slate-800 uppercase tracking-wide'>Marked days this month</h3>
                </div>
                {loading ? (
                    <p className='text-sm text-slate-500'>Loading attendance…</p>
                ) : error ? (
                    <p className='text-sm text-amber-700'>{error}</p>
                ) : recentRows.length === 0 ? (
                    <p className='text-sm text-slate-500'>No attendance marks recorded for this month yet.</p>
                ) : (
                    <div className='overflow-x-auto border border-slate-200 rounded-xl'>
                        <table className='w-full text-left text-sm'>
                            <thead className='bg-slate-50 text-xs font-semibold text-slate-600 border-b'>
                                <tr>
                                    <th className='px-3 py-2'>Date</th>
                                    <th className='px-3 py-2'>Status</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-slate-100'>
                                {recentRows.map((row) => (
                                    <tr key={row.day}>
                                        <td className='px-3 py-2'>
                                            {String(row.day).padStart(2, '0')}/
                                            {String(selectMonth.getMonth() + 1).padStart(2, '0')}/
                                            {selectMonth.getFullYear()}
                                        </td>
                                        <td className='px-3 py-2 font-medium'>
                                            {STATUS_LABEL[row.code] || row.code}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default StudentAttendanceDetails
