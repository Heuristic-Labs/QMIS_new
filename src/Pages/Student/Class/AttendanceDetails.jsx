import React, { useCallback, useEffect, useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { CalendarRange, BadgePercent, CircleCheck, Download, Calendar, XCircle, ArrowRight } from 'lucide-react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import AttendanceCalendar from './Components/AttendanceCalendar'
import { NavLink } from 'react-router-dom'
import { useActiveStudent } from '../../../context/ActiveStudentContext'
import { isApiAttendanceEnabled } from '../../../services/apiClient'
import { studentAttendanceCalendarApi } from '../../../services/attendanceApi'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import PlacementAwaitingNotice, { isStudentPlaced } from './Components/PlacementAwaitingNotice'
import { isStudentRecordId, recentAttendanceDays, splitAttendanceCalendar, summarizeAttendanceMonth } from './studentAttendanceMonth'

const recentStatusStyles = {
    P: 'bg-[#E8F0FE] text-[#0C1E5B]',
    A: 'bg-[#FDF3F4] text-[#980E0F]',
    H: 'bg-[#EDEEF5] text-[#808080]',
    HD: 'bg-amber-100 text-amber-800',
    L: 'bg-blue-100 text-blue-800',
    OD: 'bg-violet-100 text-violet-800',
}

const AttendanceDetails = () => {
    const { routePrefix, activeStudentId, activeStudent } = useActiveStudent()
    const apiMode = isApiAttendanceEnabled()
    const placed = isStudentPlaced(activeStudent)
    const [selectMonth, setSelectMonth] = useState(new Date())
    const [dayMap, setDayMap] = useState({})
    const [sessions, setSessions] = useState({})
    const [loadError, setLoadError] = useState('')

    const summary = useMemo(() => summarizeAttendanceMonth(dayMap), [dayMap])
    const recent = useMemo(() => recentAttendanceDays(dayMap, sessions), [dayMap, sessions])
    const percentage = apiMode ? (summary.percentage ?? 0) : 0

    const fetchAttendance = useCallback(async (year, month) => {
        if (!apiMode) return {}
        if (!isStudentRecordId(activeStudentId)) {
            throw new Error('Your student profile is not linked yet.')
        }
        const rows = await studentAttendanceCalendarApi(activeStudentId, year, month)
        const parsed = splitAttendanceCalendar(rows && typeof rows === 'object' ? rows : {})
        setSessions(parsed.sessions)
        return parsed.days
    }, [apiMode, activeStudentId])

    useEffect(() => {
        if (!apiMode || !selectMonth) {
            setDayMap({})
            setLoadError('')
            return undefined
        }
        let cancelled = false
        fetchAttendance(selectMonth.getFullYear(), selectMonth.getMonth() + 1)
            .then((rows) => {
                if (!cancelled) {
                    setDayMap(rows)
                    setLoadError('')
                }
            })
            .catch((error) => {
                if (!cancelled) {
                    setDayMap({})
                    setSessions({})
                    setLoadError(error?.message || 'Attendance could not be loaded.')
                }
            })
        return () => { cancelled = true }
    }, [apiMode, fetchAttendance, selectMonth])

    const onCalendarMonth = useCallback((year, monthIndex) => {
        setSelectMonth((current) => {
            if (current && current.getFullYear() === year && current.getMonth() === monthIndex) return current
            return new Date(year, monthIndex, 1)
        })
    }, [])

    const attendanceChartOption = useMemo(() => ({
        series: [{
            type: 'gauge',
            startAngle: 90,
            endAngle: -270,
            min: 0,
            max: 100,
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            progress: {
                show: true,
                width: 18,
                roundCap: true,
                itemStyle: { color: '#FF8C00' },
            },
            axisLine: {
                lineStyle: {
                    width: 18,
                    color: [[1, 'rgba(255, 152, 0, 0.25)']],
                },
            },
            data: [{ value: percentage }],
            detail: { show: false },
        }],
    }), [percentage])

    if (activeStudent?.placementStatus !== undefined && !placed) {
        return (
            <section className='space-y-4'>
                <PlacementAwaitingNotice studentName={activeStudent?.name} featureLabel='class attendance' />
            </section>
        )
    }

    return (
        <section>
            <IntegrationNotice
                state={apiMode ? 'connected' : 'demo'}
                title={apiMode ? 'Attendance loads from the school server' : 'Attendance API is off'}
                description={apiMode
                    ? 'This calendar is for the signed-in student (or the parent’s selected child) only. Empty months stay empty.'
                    : 'Connect the campus API and sign in to see real present / absent marks.'}
            />

            <div className='bg-white rounded-2xl shadow-md p-4 mt-2'>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end'>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Select Month</label>

                        <div className='relative w-full'>
                            <DatePicker
                                selected={selectMonth}
                                onChange={(date) => setSelectMonth(date)}
                                isClearable={true}
                                showMonthYearDropdown={true}
                                scrollableMonthYearDropdown={true}
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-3 pr-10 focus:outline-none'
                            />

                            <Calendar
                                size={16}
                                className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none'
                            />
                        </div>
                    </div>

                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor="class" className='text-base font-medium text-[#808080]'>Exams Filter</label>
                        <select name="" id="" className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'>
                            <option value="">All</option>
                        </select>
                    </div>

                    <NavLink
                        to={`${routePrefix}/class/attendance-report`}
                        className='bg-[#515DEF] text-white flex items-center gap-x-2 justify-center uppercase text-sm px-6 py-3 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        <Download className='w-4 h-4' />
                        Open Report
                    </NavLink>

                    <button className='bg-[#515DEF] text-white uppercase text-sm px-6 py-3 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'>
                        Clear Filters
                    </button>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-6'>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-4'>
                    <div className='bg-[#F0F8FE] border border-[#D2E2F0] rounded-xl p-4 flex justify-center items-center'>
                        <div className='flex flex-col items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#BFD9F8] p-4'>
                                <CalendarRange className='text-[#515DEF] w-10 h-10' />
                            </div>
                            <div className='flex flex-col items-center gap-y-2'>
                                <h3 className='text-lg font-bold text-[#0C1E5B]'>Total Working Days</h3>
                                <span className='text-4xl font-bold text-[#0C1E5B]'>{apiMode ? summary.working : '—'}</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#F1FCF2] border border-[#D1E7CC] rounded-xl p-4 flex justify-center items-center'>
                        <div className='flex flex-col items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#C7E9C7] p-4'>
                                <CircleCheck className='text-[#0B6D2C] w-10 h-10' />
                            </div>
                            <div className='flex flex-col items-center gap-y-2'>
                                <h3 className='text-lg font-bold text-[#0B6D2C]'>Present Days</h3>
                                <span className='text-4xl font-bold text-[#0B6D2C]'>{apiMode ? summary.present : '—'}</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#FDF3F4] border border-[#F5D7DA] rounded-xl p-4 flex justify-center items-center'>
                        <div className='flex flex-col items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#F2C9CB] p-4'>
                                <XCircle className='text-[#980E0F] w-10 h-10' />
                            </div>
                            <div className='flex flex-col items-center gap-y-2'>
                                <h3 className='text-lg font-bold text-[#980E0F]'>Absent Days</h3>
                                <span className='text-4xl font-bold text-[#980E0F]'>{apiMode ? summary.absent : '—'}</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#F9F7FE] border border-[#DFDDEF] rounded-xl p-4 flex justify-center items-center'>
                        <div className='flex flex-col items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#E1D7FD] p-4'>
                                <BadgePercent className='text-[#2515B4] w-10 h-10' />
                            </div>
                            <div className='flex flex-col items-center gap-y-2'>
                                <h3 className='text-lg font-bold text-[#2515B4]'>Attendance Percentage</h3>
                                <span className='text-4xl font-bold text-[#2515B4]'>{apiMode && summary.percentage != null ? `${summary.percentage}%` : '—'}</span>
                                <span className='text-sm font-medium text-[#667085]'>
                                    {apiMode && summary.percentage != null
                                        ? (summary.percentage >= 85 ? 'Good' : summary.percentage >= 75 ? 'Fair' : 'Needs attention')
                                        : 'No working days yet'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-x-6 gap-y-4 mt-6'>
                <div className='col-span-4'>
                    <AttendanceCalendar
                        fetchAttendance={apiMode ? fetchAttendance : async () => ({})}
                        initialYear={selectMonth?.getFullYear()}
                        initialMonth={selectMonth?.getMonth()}
                        onMonthChange={onCalendarMonth}
                    />
                </div>

                <div className='col-span-2'>
                    <div className='bg-white rounded-2xl shadow-md p-6 flex flex-col gap-6 h-full'>
                        <h3 className='text-xl font-bold text-[#0C1E5B] text-center'>Overall Attendance</h3>

                        <div className='relative w-[200px] h-[200px] mx-auto shrink-0'>
                            <ReactECharts
                                option={attendanceChartOption}
                                style={{ height: '200px', width: '200px' }}
                                opts={{ renderer: 'svg' }}
                            />
                            <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
                                <span className='text-2xl font-bold text-[#0C1E5B]'>
                                    {apiMode && summary.percentage != null ? `${summary.percentage.toFixed(2)}%` : '—'}
                                </span>
                                <span className='text-sm font-medium text-[#FF8C00] mt-1'>Average</span>
                            </div>
                        </div>

                        <div className='flex flex-col gap-4'>
                            <div className='flex items-center justify-between'>
                                <span className='text-base font-bold text-[#0C1E5B]'>Total Classes</span>
                                <span className='text-base font-bold text-[#0C1E5B]'>{apiMode ? summary.working : '—'}</span>
                            </div>
                            <div className='flex items-center justify-between'>
                                <span className='text-base font-bold text-[#0C1E5B]'>Classes Attended</span>
                                <span className='text-base font-bold text-[#0C1E5B]'>{apiMode ? summary.present : '—'}</span>
                            </div>
                            <div className='flex items-center justify-between'>
                                <span className='text-base font-bold text-[#0C1E5B]'>Classes Missed</span>
                                <span className='text-base font-bold text-[#0C1E5B]'>{apiMode ? summary.absent : '—'}</span>
                            </div>
                        </div>

                        <hr className='border-t border-[#E0E0E0] rounded-full' />

                        <p className='text-sm text-[#808080]'>
                            Note: Percentage uses present and half days against working days. Holidays are not counted.
                        </p>
                    </div>
                </div>
            </div>


            <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-x-6 gap-y-4 mt-6'>
                <div className='col-span-4'>
                    <div className='bg-white rounded-2xl shadow-md p-6'>
                        <h3 className='text-lg font-bold text-[#0C1E5B] mb-4'>Subject-wise Attendance Summary</h3>
                        <div className="relative overflow-x-auto">
                            <table className="w-full text-sm text-left rtl:text-right">
                                <thead className="text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg">
                                    <tr>
                                        <th className="px-4 py-3.5 text-[#0C1E5B] font-semibold rounded-s-lg">Subject</th>
                                        <th className="px-4 py-3.5 text-[#0C1E5B] font-semibold text-center">Total Classes</th>
                                        <th className="px-4 py-3.5 text-[#0C1E5B] font-semibold text-center">Present</th>
                                        <th className="px-4 py-3.5 text-[#0C1E5B] font-semibold text-center">Absent</th>
                                        <th className="px-4 py-3.5 text-[#0C1E5B] font-semibold text-center rounded-e-lg">Percentage</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    <tr className="border-b text-[#667085] border-[#E0E0E0]">
                                        <td className="px-4 py-4" colSpan={5}>
                                            Attendance is stored by day for this student. Subject-wise rows are not on the server.
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                <div className='col-span-2'>
                    <div className='bg-white rounded-2xl shadow-md p-6 flex flex-col h-full'>
                        <h3 className='text-lg font-bold text-[#0C1E5B] mb-4'>Recent Attendance</h3>

                        {loadError ? <p className='text-sm text-[#980E0F]' role='alert'>{loadError}</p> : null}
                        <div className='flex flex-col gap-5 flex-1'>
                            {recent.length === 0 ? (
                                <p className='text-sm text-[#667085]'>No attendance has been recorded for this month.</p>
                            ) : recent.map((item) => (
                                <div key={item.iso} className='flex items-center gap-3'>
                                    <span
                                        className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${recentStatusStyles[item.code] || recentStatusStyles.H}`}
                                    >
                                        {item.code}
                                    </span>
                                    <div className='flex flex-1 items-center justify-between gap-2 min-w-0'>
                                        <span className='text-sm font-bold text-[#0C1E5B] whitespace-nowrap'>{item.dateLabel}</span>
                                        <span className='text-sm text-[#0C1E5B] truncate'>{item.label}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <NavLink to={`${routePrefix}/class/attendance-report`} className='flex justify-center items-center gap-1.5 text-base font-medium text-[#515DEF] text-center underline-offset-8 underline decoration-[#515DEF] mt-6 hover:opacity-80 transition-opacity cursor-pointer'>
                            View Full Report
                            <ArrowRight className='w-4 h-4' />
                        </NavLink>
                    </div>
                </div>
            </div>

        </section>
    )
}

export default AttendanceDetails