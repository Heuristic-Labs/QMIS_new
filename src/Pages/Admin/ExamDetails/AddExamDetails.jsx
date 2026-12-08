import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar } from 'lucide-react'
import { toast } from 'react-toastify'
import { IntegrationNotice } from '../../../Common/ui'
import { isApiAuthEnabled } from '../../../services/apiClient'
import { useClassCatalogVersion } from '../../../Common/RBAC/useClassCatalogOptions'
import { useTeacherRoster } from '../../Principal/TeacherAllocation/useTeacherRoster'
import {
    CLASS_OPTIONS,
    SUBJECT_OPTIONS,
    ROOM_OPTIONS,
    INVIGILATOR_OPTIONS,
    addExamDetail,
} from './examDetailsData'

const AddExamDetails = () => {
    const navigate = useNavigate()
    const apiMode = isApiAuthEnabled()
    const [examName, setExamName] = useState('')
    useClassCatalogVersion()
    useTeacherRoster()
    const [className, setClassName] = useState('')
    const [subject, setSubject] = useState('')
    const [examDate, setExamDate] = useState(new Date())
    const [startTime, setStartTime] = useState('09:00')
    const [endTime, setEndTime] = useState('12:00')
    const [room, setRoom] = useState(ROOM_OPTIONS[0])
    const [invigilator, setInvigilator] = useState('')

    const handleSave = (e) => {
        e.preventDefault()
        if (apiMode) {
            toast.error('Exam schedules are managed through Principal > Examination Timetable (/api/v1/exams).')
            return
        }
        if (!examName.trim()) {
            toast.error('Exam name is required.')
            return
        }
        if (!className || !subject || !invigilator) {
            toast.error('Choose a class, subject and invigilator.')
            return
        }

        const dateStr = examDate ? examDate.toLocaleDateString('en-GB').replace(/\//g, '-') : ''

        try {
            addExamDetail({
                examName: examName.trim(),
                className,
                section: 'A',
                subject,
                examDate: dateStr,
                startTime: startTime ? `${startTime}` : '09:00 AM',
                endTime: endTime ? `${endTime}` : '12:00 PM',
                room,
                invigilator,
            })
            toast.success('Exam details saved successfully!')
            navigate('/admin/exam-details/exam-details-list')
        } catch (err) {
            toast.error('Failed to save exam details: ' + err.message)
        }
    }

    return (
        <section className='space-y-4'>
            {apiMode ? (
                <IntegrationNotice
                    state='disconnected'
                    title='Exam scheduling is owned by Principal → Examination Timetable'
                    description='Admin Exam Details lists live schedules from /api/v1/exams. Create or publish exams as Principal — Admin does not write a second local copy.'
                    action={(
                        <NavLink
                            to='/principal/examination-timetable'
                            className='text-sm font-semibold text-[var(--erp-indigo)] hover:underline'
                        >
                            Open Principal Examination Timetable
                        </NavLink>
                    )}
                />
            ) : null}

            <form onSubmit={handleSave}>
                <div className='bg-white rounded-2xl shadow-md p-4'>
                    <h2 className='text-xl font-semibold text-black'>Exam Details Information</h2>

                    <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:mt-8 mt-2'>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='exam-name' className='text-base font-medium text-[#1E1E1E]'>Exam Name:</label>
                            <input
                                id='exam-name'
                                type='text'
                                value={examName}
                                onChange={(e) => setExamName(e.target.value)}
                                placeholder='e.g. Mid Term Assessment'
                                required
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full disabled:bg-slate-50'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='class-select' className='text-base font-medium text-[#1E1E1E]'>Class:</label>
                            <select
                                id='class-select'
                                value={className}
                                onChange={(e) => setClassName(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white disabled:bg-slate-50'
                            >
                                <option value=''>Select class</option>
                                {CLASS_OPTIONS.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='subject-select' className='text-base font-medium text-[#1E1E1E]'>Subject:</label>
                            <select
                                id='subject-select'
                                value={subject}
                                onChange={(e) => setSubject(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white disabled:bg-slate-50'
                            >
                                <option value=''>Select subject</option>
                                {SUBJECT_OPTIONS.map((s) => (
                                    <option key={s} value={s}>{s}</option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-base font-medium text-[#1E1E1E]'>Exam Date:</label>
                            <div className='relative w-full'>
                                <DatePicker
                                    selected={examDate}
                                    onChange={(date) => setExamDate(date)}
                                    isClearable={!apiMode}
                                    disabled={apiMode}
                                    dateFormat='dd/MM/yyyy'
                                    showMonthYearDropdown={true}
                                    scrollableMonthYearDropdown={true}
                                    className='w-full text-sm text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-3 py-3 pr-10 focus:outline-none disabled:bg-slate-50'
                                />
                                <Calendar
                                    size={16}
                                    className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none'
                                />
                            </div>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='start-time' className='text-base font-medium text-[#1E1E1E]'>Start Time:</label>
                            <input
                                id='start-time'
                                type='time'
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full disabled:bg-slate-50'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='end-time' className='text-base font-medium text-[#1E1E1E]'>End Time:</label>
                            <input
                                id='end-time'
                                type='time'
                                value={endTime}
                                onChange={(e) => setEndTime(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full disabled:bg-slate-50'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='room-select' className='text-base font-medium text-[#1E1E1E]'>Room:</label>
                            <select
                                id='room-select'
                                value={room}
                                onChange={(e) => setRoom(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white disabled:bg-slate-50'
                            >
                                {ROOM_OPTIONS.map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='invigilator-select' className='text-base font-medium text-[#1E1E1E]'>Invigilator:</label>
                            <select
                                id='invigilator-select'
                                value={invigilator}
                                onChange={(e) => setInvigilator(e.target.value)}
                                disabled={apiMode}
                                className='text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white disabled:bg-slate-50'
                            >
                                <option value=''>Select invigilator</option>
                                {INVIGILATOR_OPTIONS.map((inv) => (
                                    <option key={inv} value={inv}>{inv}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div className='flex sm:justify-end justify-center gap-x-4 mt-6'>
                    <button
                        type='button'
                        onClick={() => navigate('/admin/exam-details/exam-details-list')}
                        className='bg-white text-[#515DEF] text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white transition-all duration-200 cursor-pointer md:w-auto w-full'
                    >
                        Back to Exam Details
                    </button>
                    {!apiMode ? (
                        <button
                            type='submit'
                            className='bg-[#515DEF] text-white text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full'
                        >
                            Save Changes
                        </button>
                    ) : null}
                </div>
            </form>
        </section>
    )
}

export default AddExamDetails
