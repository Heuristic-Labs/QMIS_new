import React, { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import ExamTimeTableModal from '../../Teacher/CreateExamSchedule/Components/ExamTimeTableModal'
import { loadMergedExamRecords } from '../../../Common/ExamSchedule/examScheduleData'
import { buildPortalTimetable, filterPortalExams } from '../../../Common/Results/examScheduleView'
import { useActiveStudent } from '../../../context/ActiveStudentContext'

const classLabelOf = (record) => {
    const className = record.className || ''
    const section = String(record.section || '').trim()
    if (!section || /^all(\s+sections)?$/i.test(section)) {
        return className ? `${className} · All sections` : '—'
    }
    return `${className} - ${section}`
}

const toPortalRow = (record) => {
    const timelines = Array.isArray(record.timelines) ? record.timelines : []
    return {
        ...record,
        examId: record.examId || record.id,
        examName: record.examName || record.name || '',
        classLabel: record.classLabel || classLabelOf(record),
        teacherName: record.teacherName || '—',
        timelines,
        timetable: record.timetable?.timeSlots?.length
            ? record.timetable
            : buildPortalTimetable(timelines),
    }
}

const ExamSchedule = () => {
    const location = useLocation()
    const { activeStudent } = useActiveStudent()
    const [schedules, setSchedules] = useState([])
    const [loading, setLoading] = useState(true)
    const [fromDate, setFromDate] = useState(null)
    const [toDate, setToDate] = useState(null)
    const [search, setSearch] = useState('')
    const [timeTableModal, setTimeTableModal] = useState(null)

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        loadMergedExamRecords()
            .then((rows) => {
                if (!cancelled) setSchedules((Array.isArray(rows) ? rows : []).map(toPortalRow))
            })
            .catch(() => {
                if (!cancelled) setSchedules([])
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [location.pathname])

    const filteredSchedules = useMemo(
        () => filterPortalExams(schedules, {
            className: activeStudent?.className,
            section: activeStudent?.section,
            search,
            fromDate,
            toDate,
        }),
        [schedules, search, fromDate, toDate, activeStudent],
    )

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button
                        type='button'
                        onClick={() => {
                            setSearch('')
                            setFromDate(null)
                            setToDate(null)
                        }}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-2 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                    <p className='text-sm text-[#667085]'>
                        Director-approved exam schedules for{' '}
                        {activeStudent?.className
                            ? `${activeStudent.className}${activeStudent.section ? `-${activeStudent.section}` : ''}`
                            : 'your class'}
                        .
                    </p>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            type='text'
                            id='search'
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder='Exam ID, name...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>From</label>
                        <div className='relative w-full'>
                            <DatePicker
                                selected={fromDate}
                                onChange={(date) => setFromDate(date)}
                                isClearable
                                showMonthYearDropdown
                                scrollableMonthYearDropdown
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>To</label>
                        <div className='relative'>
                            <DatePicker
                                selected={toDate}
                                onChange={(date) => setToDate(date)}
                                isClearable
                                showMonthYearDropdown
                                scrollableMonthYearDropdown
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Exam Schedule List</h2>
                </div>
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Exam ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Exam Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Start Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>End Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Teacher Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>View Timetable</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className='px-2 py-8 text-center text-[#667085]'>
                                        Loading exam schedules…
                                    </td>
                                </tr>
                            ) : filteredSchedules.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className='px-2 py-8 text-center text-[#667085]'>
                                        No approved exam schedules found for your class.
                                    </td>
                                </tr>
                            ) : (
                                filteredSchedules.map((record) => (
                                    <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                        <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg' title={String(record.examId)}>
                                            {String(record.examId).length > 12
                                                ? `${String(record.examId).slice(0, 8)}…`
                                                : record.examId}
                                        </td>
                                        <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{record.examName}</td>
                                        <td className='px-2 py-4'>{record.classLabel}</td>
                                        <td className='px-2 py-4'>{record.startDate}</td>
                                        <td className='px-2 py-4'>{record.endDate}</td>
                                        <td className='px-2 py-4'>{record.teacherName || '—'}</td>
                                        <td className='px-2 py-4 rounded-e-lg'>
                                            <button
                                                type='button'
                                                onClick={() => setTimeTableModal(record)}
                                                className='bg-[#515DEF] text-white text-sm px-3 py-1.5 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer whitespace-nowrap'
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>
                    Showing {filteredSchedules.length === 0 ? 0 : 1} to {filteredSchedules.length} of {filteredSchedules.length} entries
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer'>
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#515DEF] text-white border border-[#515DEF] rounded-full cursor-pointer'>
                        1
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer'>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExamTimeTableModal
                open={Boolean(timeTableModal)}
                onClose={() => setTimeTableModal(null)}
                examName={timeTableModal?.examName}
                timetable={timeTableModal?.timetable}
            />
        </section>
    )
}

export default ExamSchedule
