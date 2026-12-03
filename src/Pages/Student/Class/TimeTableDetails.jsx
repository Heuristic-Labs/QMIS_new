import React, { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import WeeklyTimetable from '../Components/WeeklyTimetable'
import { listAcademicsCollectionApi } from '../../../services/academicsApi'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const clockLabel = (value) => {
    const match = String(value || '').match(/^(\d{1,2}):(\d{2})/)
    if (!match) return String(value || '')
    const hours = Number(match[1])
    const minutes = match[2]
    const suffix = hours >= 12 ? 'PM' : 'AM'
    const hour = hours % 12 || 12
    return `${String(hour).padStart(2, '0')}:${minutes} ${suffix}`
}

const periodLabel = (row) => `${clockLabel(row.startTime)} - ${clockLabel(row.endTime)}`

const isApprovedTimetable = (record) => {
    const status = String(record.approvalStatus || record.status || '').toLowerCase()
    return status === 'approved'
}

const approvedPeriods = (rows) => (Array.isArray(rows) ? rows : []).flatMap((record) => {
    if (!isApprovedTimetable(record)) return []
    return (record.timelines || []).filter((row) => row?.day && row?.subject)
})

const cellForSlot = (schedule, slot) => schedule?.[slot.label]

const TimeTableDetails = ({ weeklyOnly = false }) => {
    const [rows, setRows] = useState([])
    const [loadError, setLoadError] = useState('')
    const [loaded, setLoaded] = useState(false)
    const [fromDate, setFromDate] = useState(new Date())
    const [activeTab, setActiveTab] = useState(weeklyOnly ? 2 : 1)

    useEffect(() => {
        let cancelled = false
        listAcademicsCollectionApi('class-timetables')
            .then((list) => {
                if (!cancelled) {
                    setRows(Array.isArray(list) ? list : [])
                    setLoadError('')
                }
            })
            .catch((error) => {
                if (!cancelled) setLoadError(error?.message || 'The class timetable could not be loaded.')
            })
            .finally(() => {
                if (!cancelled) setLoaded(true)
            })
        return () => { cancelled = true }
    }, [])

    const periods = useMemo(() => approvedPeriods(rows), [rows])

    const schedule = useMemo(() => {
        const grid = {}
        periods.forEach((row) => {
            const label = periodLabel(row)
            if (!grid[label]) grid[label] = {}
            grid[label][row.day] = { subject: row.subject, teacher: row.teacher || '' }
        })
        return grid
    }, [periods])

    const timeSlots = useMemo(
        () => Object.keys(schedule).map((label) => ({ time: label.replace(' - ', ' -\n'), label })),
        [schedule],
    )
    const filledSlots = timeSlots.filter((slot) => cellForSlot(schedule, slot)).length

    const dayName = WEEKDAYS[fromDate.getDay()]
    const dailyRows = periods
        .filter((row) => row.day === dayName)
        .map((row, index) => ({
            key: `${row.day}-${row.startTime}-${index}`,
            period: row.periodNumber || String(index + 1),
            time: periodLabel(row),
            subject: row.subject,
            teacher: row.teacher || '—',
            date: format(fromDate, 'dd-MM-yyyy'),
        }))

    const empty = loaded && periods.length === 0

    const weekly = (
        <WeeklyTimetable
            schedule={schedule}
            timeSlots={timeSlots.length ? timeSlots : [{ time: '—', label: '—' }]}
        />
    )

    if (weeklyOnly) {
        return (
            <section>
                <div className='bg-white rounded-2xl shadow-md p-4'>
                    <h2 className='text-xl font-medium text-black mb-4'>Timetable</h2>
                    {loadError && <p className='text-sm text-rose-700 mb-3'>{loadError}</p>}
                    {empty && <p className='text-sm text-[#667085] mb-3'>No approved class timetable for your class.</p>}
                    {weekly}
                </div>
            </section>
        )
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]' htmlFor='timetable-day'>Day</label>
                        <input
                            id='timetable-day'
                            type='date'
                            value={format(fromDate, 'yyyy-MM-dd')}
                            onChange={(event) => {
                                const next = event.target.value ? new Date(`${event.target.value}T00:00:00`) : new Date()
                                setFromDate(next)
                            }}
                            className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <h2 className='text-xl font-medium text-black mb-4'>Time Table List</h2>
                {loadError && <p className='text-sm text-rose-700 mb-3'>{loadError}</p>}
                <div className='flex gap-4 my-4'>
                    {[
                        { id: 1, label: 'Daily Time Table' },
                        { id: 2, label: 'Weekly Time Table' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type='button'
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-2 pb-1 text-sm md:text-lg font-medium cursor-pointer ${activeTab === tab.id ? 'text-[#515DEF] border-b-2 border-[#515DEF] font-semibold' : 'text-[#808080]'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 1 && (
                    <div className='relative overflow-x-auto'>
                        <table className='w-full text-sm text-left'>
                            <thead className='text-xs bg-[#EDEEF5]'>
                                <tr>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Period</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Time</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Date</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Teacher</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dailyRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className='px-2 py-8 text-center text-[#667085]'>
                                            {empty ? 'No approved class timetable for your class.' : `No period on ${dayName}.`}
                                        </td>
                                    </tr>
                                ) : dailyRows.map((row) => (
                                    <tr key={row.key} className='border-b text-[#667085] border-[#f2f4f7]'>
                                        <td className='px-2 py-4'>{row.period}</td>
                                        <td className='px-2 py-4'>{row.time}</td>
                                        <td className='px-2 py-4'>{row.subject}</td>
                                        <td className='px-2 py-4'>{row.date}</td>
                                        <td className='px-2 py-4'>{row.teacher}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {activeTab === 2 && (
                    <>
                        {empty && <p className='text-sm text-[#667085] mb-3'>No approved class timetable for your class.</p>}
                        {weekly}
                    </>
                )}
            </div>

            <p className='text-sm font-medium text-[#515DEF] px-4 mt-4'>
                Showing {activeTab === 1 ? dailyRows.length : filledSlots} entries
            </p>
        </section>
    )
}

export default TimeTableDetails
