import React, { useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar } from 'lucide-react'
import {
    CLASSES,
    SECTIONS,
    SUBJECTS,
    MEETING_PLATFORMS,
    formatOnlineClassDate,
} from '../onlineClassData'

export const ONLINE_CLASS_FORM_ID = 'online-class-form'

const inputClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'

const selectClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white'

const parseDate = (value) => {
    if (!value) return new Date()
    if (value instanceof Date) return value
    const [day, month, year] = String(value).split('-').map(Number)
    if (!day || !month || !year) return new Date()
    return new Date(year, month - 1, day)
}

const OnlineClassForm = ({ record, onSubmit, formId = ONLINE_CLASS_FORM_ID }) => {
    const [subject, setSubject] = useState(record?.subject ?? '')
    const [className, setClassName] = useState(record?.className ?? '')
    const [section, setSection] = useState(record?.section ?? '')
    const [topic, setTopic] = useState(record?.topic ?? '')
    const [onlineClassDate, setOnlineClassDate] = useState(() => parseDate(record?.date))
    const [startTime, setStartTime] = useState(record?.startTime ?? '')
    const [endTime, setEndTime] = useState(record?.endTime ?? '')
    const [meetingPlatform, setMeetingPlatform] = useState(record?.meetingPlatform ?? '')
    const [meetingLink, setMeetingLink] = useState(record?.meetingLink ?? '')

    const handleSubmit = (event) => {
        event.preventDefault()
        if (!onSubmit) return
        onSubmit({
            subject,
            className,
            section,
            topic,
            date: formatOnlineClassDate(onlineClassDate),
            startTime,
            endTime,
            meetingPlatform,
            meetingLink,
        })
    }

    return (
        <form id={formId} onSubmit={handleSubmit} className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6 lg:mt-8 mt-2'>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='subject' className='text-base font-medium text-[#1E1E1E]'>Subject:</label>
                <select id='subject' value={subject} onChange={(e) => setSubject(e.target.value)} className={selectClass} required>
                    <option value=''>--Select--</option>
                    {SUBJECTS.map((item) => (
                        <option key={item} value={item}>{item}</option>
                    ))}
                </select>
            </div>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='class-name' className='text-base font-medium text-[#1E1E1E]'>Class:</label>
                <select id='class-name' value={className} onChange={(e) => setClassName(e.target.value)} className={selectClass} required>
                    <option value=''>--Select--</option>
                    {CLASSES.map((item) => (
                        <option key={item} value={item}>{item}</option>
                    ))}
                </select>
            </div>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='section' className='text-base font-medium text-[#1E1E1E]'>Section:</label>
                <select id='section' value={section} onChange={(e) => setSection(e.target.value)} className={selectClass} required>
                    <option value=''>--Select--</option>
                    {SECTIONS.map((item) => (
                        <option key={item} value={item}>{item}</option>
                    ))}
                </select>
            </div>
            <div className='flex flex-col gap-y-2 sm:col-span-2 lg:col-span-3'>
                <label htmlFor='topic' className='text-base font-medium text-[#1E1E1E]'>Topic:</label>
                <input type='text' id='topic' value={topic} onChange={(e) => setTopic(e.target.value)} placeholder='e.g. Quadratic Equations' className={inputClass} required />
            </div>
            <div className='flex flex-col gap-y-2'>
                <label className='text-base font-medium text-[#1E1E1E]'>Date:</label>
                <div className='relative'>
                    <DatePicker
                        selected={onlineClassDate}
                        onChange={(date) => setOnlineClassDate(date)}
                        dateFormat='dd/MM/yyyy'
                        isClearable
                        className='w-full text-sm text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-3 py-3 pr-10 focus:outline-none'
                    />
                    <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                </div>
            </div>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='start-time' className='text-base font-medium text-[#1E1E1E]'>Start Time:</label>
                <input type='text' id='start-time' value={startTime} onChange={(e) => setStartTime(e.target.value)} placeholder='e.g. 09:00 AM' className={inputClass} required />
            </div>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='end-time' className='text-base font-medium text-[#1E1E1E]'>End Time:</label>
                <input type='text' id='end-time' value={endTime} onChange={(e) => setEndTime(e.target.value)} placeholder='e.g. 10:00 AM' className={inputClass} required />
            </div>
            <div className='flex flex-col gap-y-2'>
                <label htmlFor='meeting-platform' className='text-base font-medium text-[#1E1E1E]'>Meeting Platform:</label>
                <select id='meeting-platform' value={meetingPlatform} onChange={(e) => setMeetingPlatform(e.target.value)} className={selectClass} required>
                    <option value=''>--Select--</option>
                    {MEETING_PLATFORMS.map((platform) => (
                        <option key={platform} value={platform}>{platform}</option>
                    ))}
                </select>
            </div>
            <div className='flex flex-col gap-y-2 sm:col-span-2 lg:col-span-3'>
                <label htmlFor='meeting-link' className='text-base font-medium text-[#1E1E1E]'>Meeting Link:</label>
                <input type='url' id='meeting-link' value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder='https://meet.google.com/...' className={inputClass} required />
            </div>
        </form>
    )
}

export default OnlineClassForm
