import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import DatePicker from "react-datepicker"
import "react-datepicker/dist/react-datepicker.css"
import { Calendar, ChevronLeft, ChevronRight, EllipsisIcon } from "lucide-react"
import Dropdown from '../../../Common/CommonComponents/Dropdown'
import {
    HOME_FUN_UPDATED_EVENT,
    hydrateDirectorLmsFromApi,
    studentHomeworkRows,
} from './directorLmsData'

const StudentLMS = () => {
    const [fromDate, setFromDate] = useState(new Date())
    const [toDate, setToDate] = useState(new Date())
    const [search, setSearch] = useState('')
    const [subject, setSubject] = useState('')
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
                if (!cancelled) setRows(studentHomeworkRows(data.assignments, data.submissions))
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Home Fun homework could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        const refresh = () => {
            hydrateDirectorLmsFromApi()
                .then((data) => setRows(studentHomeworkRows(data.assignments, data.submissions)))
                .catch(() => {})
        }
        window.addEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        return () => {
            cancelled = true
            window.removeEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        }
    }, [])

    const subjects = useMemo(
        () => [...new Set(rows.map((row) => row.subject).filter((value) => value && value !== '—'))],
        [rows],
    )
    const visibleRows = useMemo(() => {
        const q = search.trim().toLowerCase()
        return rows.filter((row) => {
            if (subject && row.subject !== subject) return false
            if (!q) return true
            return [row.studentId, row.studentName, row.subject, row.homeworkTitle, row.teacherName]
                .join(' ')
                .toLowerCase()
                .includes(q)
        })
    }, [rows, search, subject])

    const clearFilters = () => {
        setSearch('')
        setSubject('')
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
                        <label className='text-base font-medium text-[#808080]'>Subject</label>
                        <select value={subject} onChange={(event) => setSubject(event.target.value)} className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value="">All</option>
                            {subjects.map((name) => (
                                <option key={name} value={name}>{name}</option>
                            ))}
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
                    <h2 className='text-xl font-medium text-black'>Student Home Fun List</h2>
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
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg">Student ID</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Student Name</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Homework Subject</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Homework Title</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Given By Teacher</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Homework Given Date</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Uploaded Date</th>
                                <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className="px-2 py-6 text-center text-slate-400">Loading Home Fun homework…</td>
                                </tr>
                            ) : visibleRows.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-2 py-6 text-center text-slate-400">No Home Fun homework records yet.</td>
                                </tr>
                            ) : visibleRows.map((row) => (
                                <tr key={row.id} className="border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]">
                                    <td className="px-2 py-4 rounded-s-lg">{row.studentId}</td>
                                    <td className="px-2 py-4">{row.studentName}</td>
                                    <td className="px-2 py-4">{row.subject}</td>
                                    <td className="px-2 py-4">{row.homeworkTitle}</td>
                                    <td className="px-2 py-4">{row.teacherName}</td>
                                    <td className="px-2 py-4">{row.givenDate}</td>
                                    <td className="px-2 py-4">{row.uploadedDate}</td>
                                    <td className="px-2 py-4 text-center rounded-e-lg">
                                        <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                            <NavLink
                                                to={`/director/lms/view-student-lms?id=${encodeURIComponent(row.assignmentId)}`}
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

export default StudentLMS
