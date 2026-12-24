import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import { Calendar, ChevronLeft, ChevronRight, EllipsisIcon } from "lucide-react"
import Dropdown from '../../../Common/CommonComponents/Dropdown'
import {
    HOME_FUN_UPDATED_EVENT,
    hydrateDirectorLmsFromApi,
    teacherHomeworkRows,
} from './directorLmsData'

const taskTypeBadge = {
    Homework: 'bg-[#2196F333] text-[#2196F3]',
    Assignment: 'bg-[#FF980033] text-[#FF9800]',
}

const TeacherLMS = () => {
    const [fromDate, setFromDate] = useState(new Date())
    const [toDate, setToDate] = useState(new Date())
    const [search, setSearch] = useState('')
    const [taskType, setTaskType] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [rows, setRows] = useState([])

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                const data = await hydrateDirectorLmsFromApi()
                if (!cancelled) setRows(teacherHomeworkRows(data.assignments, data.submissions))
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Teacher Home Fun could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        const refresh = () => {
            hydrateDirectorLmsFromApi()
                .then((data) => setRows(teacherHomeworkRows(data.assignments, data.submissions)))
                .catch(() => {})
        }
        window.addEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        return () => {
            cancelled = true
            window.removeEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        }
    }, [])

    const visibleRows = useMemo(() => {
        const q = search.trim().toLowerCase()
        return rows.filter((row) => {
            if (taskType && String(row.taskType).toLowerCase() !== taskType) return false
            if (!q) return true
            return [row.teacherName, row.homeworkName, row.subject, row.className, row.section]
                .join(' ')
                .toLowerCase()
                .includes(q)
        })
    }, [rows, search, taskType])

    const clearFilters = () => {
        setSearch('')
        setTaskType('')
        setFromDate(null)
        setToDate(null)
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button type='button' onClick={clearFilters} className='bg-[#515DEF] text-white uppercase text-sm px-6 py-2 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'>
                        Clear Filters
                    </button>
                    <select className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full md:max-w-xs sm:max-w-full'>
                        <option value="">From Beginning</option>
                    </select>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Search</label>
                        <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full' />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Task Type</label>
                        <select value={taskType} onChange={(event) => setTaskType(event.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value="">All</option>
                            <option value="homework">Homework</option>
                            <option value="assignment">Assignment</option>
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>From</label>
                        <div className='relative w-full'>
                            <DatePicker
                                selected={fromDate}
                                onChange={(date) => setFromDate(date)}
                                isClearable={true}
                                showMonthYearDropdown={true}
                                scrollableMonthYearDropdown={true}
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
                                isClearable={true}
                                showMonthYearDropdown={true}
                                scrollableMonthYearDropdown={true}
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Teacher Home Fun List</h2>
                </div>
                {error ? <p className='text-sm text-rose-600 mb-3'>{error}</p> : null}
                <div className='flex gap-x-2 items-center my-2'>
                    <select className='px-2 py-1.5 bg-white text-[#515DEF] border border-[#515DEF] rounded-md'>
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="30">30</option>
                    </select>
                    <span className='text-sm font-normal text-[#515DEF]'>Entries Per Page</span>
                </div>
                <div className="relative overflow-x-auto">
                    <table className="w-full text-sm text-left rtl:text-right">
                        <thead className="text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg">
                            <tr>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg">Teacher Name</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Task Type</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Class</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Section</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Subject</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Homework Name</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Assigned Date</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Reviewed Date</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Remarks</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={10} className="px-2 py-6 text-center text-slate-400">Loading teacher Home Fun…</td>
                                </tr>
                            ) : visibleRows.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="px-2 py-6 text-center text-slate-400">No teacher Home Fun records yet.</td>
                                </tr>
                            ) : visibleRows.map((row) => (
                                <tr
                                    key={row.id}
                                    className="border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]"
                                >
                                    <td className="px-2 py-4 rounded-s-lg">{row.teacherName}</td>
                                    <td className="px-2 py-4">
                                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${taskTypeBadge[row.taskType] || taskTypeBadge.Assignment}`}>
                                            {row.taskType}
                                        </span>
                                    </td>
                                    <td className="px-2 py-4">{row.className}</td>
                                    <td className="px-2 py-4">{row.section}</td>
                                    <td className="px-2 py-4">{row.subject}</td>
                                    <td className="px-2 py-4">{row.homeworkName}</td>
                                    <td className="px-2 py-4">{row.assignedDate}</td>
                                    <td className="px-2 py-4">{row.reviewedDate}</td>
                                    <td className="px-2 py-4 max-w-[200px] truncate" title={row.remarks}>{row.remarks}</td>
                                    <td className="px-2 py-4 text-center rounded-e-lg">
                                        <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                            <NavLink
                                                to={`/director/lms/view-teacher-lms?id=${encodeURIComponent(row.assignmentId)}`}
                                                className="w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer block"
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

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>Showing {visibleRows.length === 0 ? 0 : 1} to {visibleRows.length} of {visibleRows.length} entries</p>
                <div className="flex justify-center gap-x-2 flex-wrap">
                    <button type='button' className="size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer">
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className="size-8 flex justify-center items-center p-2 bg-[#EDEDF5] text-[#515DEF] hover:bg-[#515DEF] hover:text-white border border-[#E2E8F0] rounded-full cursor-pointer">
                        1
                    </button>
                    <button type='button' className="size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer">
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>
        </section>
    )
}

export default TeacherLMS
