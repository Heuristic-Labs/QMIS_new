import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download, EllipsisIcon, Plus } from 'lucide-react'
import Dropdown from '../../../Common/CommonComponents/Dropdown'
import ExportModal from '../../../Common/CommonComponents/ExportModal'
import {
    CLASSES,
    COMPLETION_STATUSES,
    SECTIONS,
    SUBJECTS,
    SYLLABUS_UPDATED_EVENT,
    filterSyllabus,
    getSyllabusList,
    hydrateSyllabusFromApi,
    statusBadgeColor,
    syllabusRouteBaseFromPath,
    updateSyllabusStatus,
} from './syllabusData'

const emptyFilters = {
    search: '',
    subject: '',
    className: '',
    section: '',
    completionStatus: '',
}

const Syllabus = () => {
    const { pathname } = useLocation()
    const routeBase = syllabusRouteBaseFromPath(pathname)
    const [records, setRecords] = useState([])
    const [filters, setFilters] = useState(emptyFilters)
    const [exportModal, setExportModal] = useState(false)
    const [entriesPerPage, setEntriesPerPage] = useState(10)
    const [page, setPage] = useState(1)
    const [statusError, setStatusError] = useState('')

    useEffect(() => {
        let cancelled = false
        const sync = () => {
            if (!cancelled) setRecords(getSyllabusList())
        }
        hydrateSyllabusFromApi().finally(sync)
        window.addEventListener(SYLLABUS_UPDATED_EVENT, sync)
        return () => {
            cancelled = true
            window.removeEventListener(SYLLABUS_UPDATED_EVENT, sync)
        }
    }, [])

    const filtered = useMemo(() => filterSyllabus(records, filters), [records, filters])
    const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage))
    const currentPage = Math.min(page, totalPages)
    const pageRows = filtered.slice((currentPage - 1) * entriesPerPage, currentPage * entriesPerPage)

    const clearFilters = () => {
        setFilters(emptyFilters)
        setPage(1)
    }

    const handleStatusChange = async (id, status) => {
        setStatusError('')
        try {
            await updateSyllabusStatus(id, status)
            setRecords(getSyllabusList())
        } catch (err) {
            setStatusError(err?.message || 'Could not update syllabus status.')
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button
                        type='button'
                        onClick={clearFilters}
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
                            value={filters.search}
                            onChange={(e) => {
                                setFilters((prev) => ({ ...prev, search: e.target.value }))
                                setPage(1)
                            }}
                            placeholder='Syllabus ID, chapter name...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='subject-filter' className='text-base font-medium text-[#808080]'>Subject</label>
                        <select
                            id='subject-filter'
                            value={filters.subject}
                            onChange={(e) => {
                                setFilters((prev) => ({ ...prev, subject: e.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {SUBJECTS.map((subject) => (
                                <option key={subject} value={subject}>{subject}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='class-filter' className='text-base font-medium text-[#808080]'>Class</label>
                        <select
                            id='class-filter'
                            value={filters.className}
                            onChange={(e) => {
                                setFilters((prev) => ({ ...prev, className: e.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {CLASSES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='section-filter' className='text-base font-medium text-[#808080]'>Section</label>
                        <select
                            id='section-filter'
                            value={filters.section}
                            onChange={(e) => {
                                setFilters((prev) => ({ ...prev, section: e.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {SECTIONS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='status-filter' className='text-base font-medium text-[#808080]'>Completion Status</label>
                        <select
                            id='status-filter'
                            value={filters.completionStatus}
                            onChange={(e) => {
                                setFilters((prev) => ({ ...prev, completionStatus: e.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {COMPLETION_STATUSES.map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <div>
                        <h2 className='text-xl font-medium text-black'>Syllabus List</h2>
                        <p className='text-sm text-[#667085] mt-1'>Empty until chapters are added. Saves to the campus syllabus collection.</p>
                    </div>
                    <div className='flex gap-x-2'>
                        <NavLink
                            to={`${routeBase}/add`}
                            className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                        >
                            <Plus size={16} />
                            Add Syllabus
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

                {statusError ? (
                    <p role='alert' className='mb-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-4 py-2'>
                        {statusError}
                    </p>
                ) : null}

                <div className='flex gap-x-2 items-center my-2'>
                    <select
                        value={entriesPerPage}
                        onChange={(e) => {
                            setEntriesPerPage(Number(e.target.value) || 10)
                            setPage(1)
                        }}
                        className='px-2 py-1.5 bg-white text-[#515DEF] border border-[#515DEF] rounded-md'
                    >
                        {[10, 20, 30, 40, 50].map((n) => (
                            <option key={n} value={n}>{n}</option>
                        ))}
                    </select>
                    <span className='text-sm font-normal text-[#515DEF]'>Entries Per Page</span>
                </div>
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Syllabus ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Section</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Chapter Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Syllabus Description</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Target Completion Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Actual Completion Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Upload Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Uploaded By</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Completion Status</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pageRows.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className='px-2 py-8 text-center text-[#667085]'>
                                        No syllabus chapters yet. Use Add Syllabus to create the first entry.
                                    </td>
                                </tr>
                            ) : (
                                pageRows.map((record) => (
                                    <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                        <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg'>{record.syllabusId}</td>
                                        <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{record.subject}</td>
                                        <td className='px-2 py-4'>{record.className}</td>
                                        <td className='px-2 py-4'>{record.section}</td>
                                        <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{record.chapterName}</td>
                                        <td className='px-2 py-4 max-w-xs'>{record.syllabusDescription}</td>
                                        <td className='px-2 py-4'>{record.targetCompletionDate}</td>
                                        <td className='px-2 py-4'>{record.actualCompletionDate}</td>
                                        <td className='px-2 py-4'>{record.uploadDate}</td>
                                        <td className='px-2 py-4'>{record.uploadedBy || '—'}</td>
                                        <td className='px-2 py-4'>
                                            <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${statusBadgeColor[record.completionStatus] || ''}`}>
                                                {record.completionStatus}
                                            </span>
                                        </td>
                                        <td className='px-2 py-4 text-center rounded-e-lg'>
                                            <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                                <button
                                                    type='button'
                                                    onClick={() => handleStatusChange(record.id, 'In-Process')}
                                                    className='w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'
                                                >
                                                    In Process
                                                </button>
                                                <button
                                                    type='button'
                                                    onClick={() => handleStatusChange(record.id, 'Completed')}
                                                    className='w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'
                                                >
                                                    Completed
                                                </button>
                                            </Dropdown>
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
                    {filtered.length === 0
                        ? 'Showing 0 entries'
                        : `Showing ${(currentPage - 1) * entriesPerPage + 1} to ${Math.min(currentPage * entriesPerPage, filtered.length)} of ${filtered.length} entries`}
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button
                        type='button'
                        disabled={currentPage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#515DEF] text-white border border-[#515DEF] rounded-full cursor-pointer'>
                        {currentPage}
                    </button>
                    <button
                        type='button'
                        disabled={currentPage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExportModal exportModal={exportModal} setExportModal={setExportModal} />
        </section>
    )
}

export default Syllabus
