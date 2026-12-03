import React, { useEffect, useMemo, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import ExportModal from '../../../../Common/CommonComponents/ExportModal'
import { IntegrationNotice } from '../../../../Common/ui'
import {
    canUseAdminAttendanceApi,
    findLatestStudentAttendanceDate,
    loadStudentAttendance,
    loadStudentAttendanceDailyTrend,
    toIsoDate,
} from '../../../../services/adminAttendanceApi'
import { useAttendanceQuery } from '../../../Admin/Attendance/useAttendanceQuery'
import AttendanceOverviewSection from '../Components/AttendanceOverviewSection'
import {
    CLASS_OPTIONS,
    filterStudentAttendance,
    SECTION_OPTIONS,
    statusBadgeColor,
    STUDENT_ATTENDANCE,
} from '../../../Admin/Attendance/Students/studentAttendanceData'

const PAGE_SIZE = 20
const emptyFilters = { search: '', className: '', section: '' }

const parseIsoLocal = (iso) => {
    const [y, m, d] = String(iso || '').split('-').map(Number)
    if (!y || !m || !d) return new Date()
    return new Date(y, m - 1, d)
}

const StudentsList = () => {
    const apiMode = canUseAdminAttendanceApi()
    const [filters, setFilters] = useState(emptyFilters)
    const [selectedDate, setSelectedDate] = useState(() => new Date())
    const [dateInitialised, setDateInitialised] = useState(false)
    const [trendState, setTrendState] = useState(null)
    const [exportModal, setExportModal] = useState(false)
    const [page, setPage] = useState(1)

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        findLatestStudentAttendanceDate()
            .then((latestIso) => {
                if (!cancelled && latestIso) {
                    setSelectedDate(parseIsoLocal(latestIso))
                    setDateInitialised(true)
                }
            })
            .catch(() => {
                if (!cancelled) setDateInitialised(true)
            })
        loadStudentAttendanceDailyTrend({ days: 7 })
            .then((trend) => {
                if (!cancelled) setTrendState(trend)
            })
            .catch(() => {})
        return () => {
            cancelled = true
        }
    }, [apiMode])

    const dateIso = toIsoDate(selectedDate || new Date())
    const queryParams = useMemo(
        () => ({ date: dateIso, className: filters.className, section: filters.section }),
        [dateIso, filters.className, filters.section],
    )
    const query = useAttendanceQuery(apiMode, loadStudentAttendance, queryParams)

    const sourceRecords = useMemo(() => {
        if (!apiMode) return filterStudentAttendance(STUDENT_ATTENDANCE, filters)
        const base = query.data?.records ?? []
        const term = filters.search.trim().toLowerCase()
        if (!term) return base
        return base.filter((record) =>
            `${record.admissionNo} ${record.studentName} ${record.className} ${record.section}`.toLowerCase().includes(term),
        )
    }, [apiMode, query.data, filters])

    const classOptions = apiMode ? (query.options?.classOptions ?? []) : CLASS_OPTIONS
    const sectionOptions = apiMode ? (query.options?.sectionOptions ?? []) : SECTION_OPTIONS

    const pageCount = Math.max(1, Math.ceil(sourceRecords.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const pageRows = sourceRecords.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    const clearFilters = () => {
        setFilters(emptyFilters)
        setSelectedDate(new Date())
        setPage(1)
    }

    return (
        <section className='space-y-6'>
            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Student Attendance (Read-Only)' : 'Browser sample student attendance'}
                description={
                    apiMode
                        ? `Showing PostgreSQL attendance records for ${dateIso}${dateInitialised ? '' : ' (locating latest marked day...)'}. Marking remains with Teachers.`
                        : 'Sample student attendance when signed out.'
                }
            />

            {apiMode && query.data?.warnings?.length > 0 && (
                <div role='status' className='rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
                    {query.data.warnings.join(' ')}
                </div>
            )}

            <AttendanceOverviewSection
                records={sourceRecords}
                groupKey='className'
                groupChartTitle='Class-wise Attendance Rate'
                weeklyTrendLabel='Student Attendance'
                weeklyTrend={apiMode ? trendState : null}
                isLive={apiMode}
            />

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4 mb-4'>
                    <button
                        type='button'
                        onClick={clearFilters}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-1.5 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            id='search'
                            type='text'
                            value={filters.search}
                            onChange={(event) => {
                                setFilters((current) => ({ ...current, search: event.target.value }))
                                setPage(1)
                            }}
                            placeholder='Admission no, student name...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='class-filter' className='text-base font-medium text-[#808080]'>Class</label>
                        <select
                            id='class-filter'
                            value={filters.className}
                            onChange={(event) => {
                                setFilters((current) => ({ ...current, className: event.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'
                        >
                            <option value=''>All Classes</option>
                            {classOptions.map((className) => (
                                <option key={className} value={className}>{className}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='section-filter' className='text-base font-medium text-[#808080]'>Section</label>
                        <select
                            id='section-filter'
                            value={filters.section}
                            onChange={(event) => {
                                setFilters((current) => ({ ...current, section: event.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'
                        >
                            <option value=''>All Sections</option>
                            {sectionOptions.map((section) => (
                                <option key={section} value={section}>{section}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Date</label>
                        <div className='relative'>
                            <DatePicker
                                selected={selectedDate}
                                onChange={(d) => {
                                    setSelectedDate(d || new Date())
                                    setPage(1)
                                }}
                                dateFormat='dd/MM/yyyy'
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Student Attendance</h2>
                    <button
                        type='button'
                        onClick={() => setExportModal(true)}
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                    >
                        <Download size={16} />
                        Export
                    </button>
                </div>

                {apiMode && query.status === 'error' ? (
                    <div role='alert' className='rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3'>
                        <p className='text-sm text-red-800'>{query.error}</p>
                        <button
                            type='button'
                            onClick={query.reload}
                            className='rounded-lg bg-[#515DEF] px-4 py-2 text-xs font-semibold text-white cursor-pointer'
                        >
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className='relative overflow-x-auto'>
                        <table className='w-full text-sm text-left'>
                            <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                                <tr>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Admission No</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Student Name</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Section</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>{apiMode ? 'Marked At' : 'On Time'}</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>{apiMode ? 'In / Out' : 'Out Time'}</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {apiMode && query.status === 'loading' ? (
                                    <tr>
                                        <td colSpan={7} className='px-2 py-8 text-center text-[#667085]'>Loading student attendance…</td>
                                    </tr>
                                ) : pageRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className='px-2 py-8 text-center text-[#667085]'>
                                            No student attendance marked on {dateIso}.
                                        </td>
                                    </tr>
                                ) : (
                                    pageRows.map((record) => {
                                        const badgeCls = statusBadgeColor[record.status]
                                            || (record.status === 'Not marked'
                                                ? 'bg-slate-100 text-slate-700'
                                                : 'bg-slate-100 text-slate-700')
                                        return (
                                            <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                                <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg'>{record.admissionNo}</td>
                                                <td className='px-2 py-4'>{record.studentName}</td>
                                                <td className='px-2 py-4'>{record.className}</td>
                                                <td className='px-2 py-4'>{record.section}</td>
                                                <td className='px-2 py-4'>{apiMode ? record.markedAt : record.onTime}</td>
                                                <td className='px-2 py-4'>{apiMode ? record.inOut : record.outTime}</td>
                                                <td className='px-2 py-4 rounded-e-lg'>
                                                    <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${badgeCls}`}>
                                                        {record.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        )
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>
                    {sourceRecords.length === 0
                        ? 'Showing 0 entries'
                        : `Showing ${(currentPage - 1) * PAGE_SIZE + 1} to ${(currentPage - 1) * PAGE_SIZE + pageRows.length} of ${sourceRecords.length} entries`}
                </p>
                <div className='flex items-center gap-x-2'>
                    <button type='button' disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'>
                        <ChevronLeft size={16} />
                    </button>
                    <span className='text-sm text-[#515DEF]'>{currentPage} / {pageCount}</span>
                    <button type='button' disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExportModal
                exportModal={exportModal}
                setExportModal={setExportModal}
                filename={`super-admin-student-attendance-${dateIso}`}
                rows={sourceRecords}
                exportDescription={<>You are exporting {sourceRecords.length} student attendance record{sourceRecords.length === 1 ? '' : 's'}.</>}
            />
        </section>
    )
}

export default StudentsList
