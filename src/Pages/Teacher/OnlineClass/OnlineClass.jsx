import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, EllipsisIcon, Plus, Download } from 'lucide-react'
import Dropdown from '../../../Common/CommonComponents/Dropdown'
import ExportModal from '../../../Common/CommonComponents/ExportModal'
import {
    CLASSES,
    SECTIONS,
    SUBJECTS,
    ONLINE_CLASS_STATUSES,
    getOnlineClasses,
    hydrateOnlineClassesFromApi,
    statusBadgeColor,
    subscribeOnlineClasses,
} from './onlineClassData'
import { canUseAcademicsApi } from '../../../services/academicsApi'
import { useListPagination } from '../../../Common/useListPagination'
import ListPagination, { PageSizeSelect } from '../../../Common/CommonComponents/ListPagination'
import { emptyListMessage } from '../../../Common/listPagination'

const OnlineClass = ({ listPath = null, addPath = null }) => {
    const location = useLocation()
    const basePath = listPath || (
        location.pathname.startsWith('/coordinator')
            ? '/coordinator/class/online-class'
            : '/teacher/class/online-class'
    )
    const effectiveAddPath = addPath || `${basePath}/add`

    const [rows, setRows] = useState(getOnlineClasses)
    const [loading, setLoading] = useState(() => canUseAcademicsApi())
    const [loadError, setLoadError] = useState('')
    const [search, setSearch] = useState('')
    const [subject, setSubject] = useState('')
    const [className, setClassName] = useState('')
    const [section, setSection] = useState('')
    const [status, setStatus] = useState('')
    const [fromDate, setFromDate] = useState(null)
    const [toDate, setToDate] = useState(null)
    const [exportModal, setExportModal] = useState(false)

    useEffect(() => {
        const unsubscribe = subscribeOnlineClasses(() => setRows(getOnlineClasses()))
        hydrateOnlineClassesFromApi()
            .then(() => setLoadError(''))
            .catch((err) => setLoadError(err?.message || 'Could not load online classes.'))
            .finally(() => {
                setRows(getOnlineClasses())
                setLoading(false)
            })
        return unsubscribe
    }, [])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        return rows.filter((record) => {
            if (subject && record.subject !== subject) return false
            if (className && record.className !== className) return false
            if (section && record.section !== section) return false
            if (status && record.status !== status) return false
            if (q) {
                const hay = `${record.onlineClassId} ${record.topic} ${record.subject} ${record.teacherName}`.toLowerCase()
                if (!hay.includes(q)) return false
            }
            return true
        })
    }, [rows, search, subject, className, section, status])

    const pagination = useListPagination(filtered, {
        resetKey: `${search}|${subject}|${className}|${section}|${status}`,
    })

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button
                        type='button'
                        onClick={() => {
                            setSearch('')
                            setSubject('')
                            setClassName('')
                            setSection('')
                            setStatus('')
                            setFromDate(null)
                            setToDate(null)
                        }}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-1.5 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            type='text'
                            id='search'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder='Online class ID, topic...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='subject-filter' className='text-base font-medium text-[#808080]'>Subject</label>
                        <select id='subject-filter' value={subject} onChange={(e) => setSubject(e.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {SUBJECTS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='class-filter' className='text-base font-medium text-[#808080]'>Class</label>
                        <select id='class-filter' value={className} onChange={(e) => setClassName(e.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {CLASSES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='section-filter' className='text-base font-medium text-[#808080]'>Section</label>
                        <select id='section-filter' value={section} onChange={(e) => setSection(e.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {SECTIONS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='status-filter' className='text-base font-medium text-[#808080]'>Status</label>
                        <select id='status-filter' value={status} onChange={(e) => setStatus(e.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {ONLINE_CLASS_STATUSES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>From</label>
                        <div className='relative w-full'>
                            <DatePicker
                                selected={fromDate}
                                onChange={(date) => setFromDate(date)}
                                isClearable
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
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Online Class List</h2>
                    <div className='flex gap-x-2'>
                        <NavLink
                            to={effectiveAddPath}
                            className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                        >
                            <Plus size={16} />
                            Add Online Class
                        </NavLink>
                        <button
                            type='button'
                            onClick={() => setExportModal(true)}
                            className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                        >
                            <Download size={16} />
                            Export
                        </button>
                    </div>
                </div>
                {loading ? <p className='text-sm text-[#667085] mb-3'>Loading online classes…</p> : null}
                {loadError ? (
                    <p className='text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2 mb-3'>{loadError}</p>
                ) : null}
                <PageSizeSelect pagination={pagination} className='my-2' />
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Online Class ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Section</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Topic</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Start Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>End Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Meeting Platform</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Meeting Link</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Status</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.rows.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className='px-2 py-8 text-center text-[#667085]'>
                                        {emptyListMessage(rows.length)}
                                    </td>
                                </tr>
                            ) : null}
                            {pagination.rows.map((record) => (
                                <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                    <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg'>{record.onlineClassId}</td>
                                    <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{record.subject}</td>
                                    <td className='px-2 py-4'>{record.className}</td>
                                    <td className='px-2 py-4'>{record.section}</td>
                                    <td className='px-2 py-4 max-w-xs'>{record.topic}</td>
                                    <td className='px-2 py-4'>{record.date}</td>
                                    <td className='px-2 py-4'>{record.startTime}</td>
                                    <td className='px-2 py-4'>{record.endTime}</td>
                                    <td className='px-2 py-4'>{record.meetingPlatform}</td>
                                    <td className='px-2 py-4 max-w-xs truncate' title={record.meetingLink}>{record.meetingLink}</td>
                                    <td className='px-2 py-4'>
                                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${statusBadgeColor[record.status] || ''}`}>
                                            {record.status}
                                        </span>
                                    </td>
                                    <td className='px-2 py-4 text-center rounded-e-lg'>
                                        <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                            <NavLink
                                                to={`${basePath}/view/${record.id}`}
                                                className='block w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'
                                            >
                                                View
                                            </NavLink>
                                        </Dropdown>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <ListPagination pagination={pagination} />
            <ExportModal
                exportModal={exportModal}
                setExportModal={setExportModal}
                filename='online-classes'
                rows={filtered}
            />
        </section>
    )
}

export default OnlineClass
