import React, { useMemo, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import ExportModal from '../../../../Common/CommonComponents/ExportModal'
import { IntegrationNotice } from '../../../../Common/ui'
import {
    canUseAdminAttendanceApi,
    loadEmployeeAttendance,
    toIsoDate,
} from '../../../../services/adminAttendanceApi'
import { useAttendanceQuery } from '../../../Admin/Attendance/useAttendanceQuery'
import AttendanceOverviewSection from '../Components/AttendanceOverviewSection'
import {
    EMPLOYEE_ATTENDANCE,
    filterEmployeeAttendance,
    ROLE_OPTIONS,
    STATUS_OPTIONS,
    statusBadgeColor,
} from '../../../Admin/Attendance/Employees/employeeAttendanceData'

const PAGE_SIZE = 20
const emptyFilters = { search: '', role: '', status: '' }

const EmployeesList = () => {
    const apiMode = canUseAdminAttendanceApi()
    const [filters, setFilters] = useState(emptyFilters)
    const [selectedDate, setSelectedDate] = useState(null)
    const [exportModal, setExportModal] = useState(false)
    const [page, setPage] = useState(1)

    const query = useAttendanceQuery(apiMode, loadEmployeeAttendance, {})

    const sourceRecords = useMemo(() => {
        if (!apiMode) return filterEmployeeAttendance(EMPLOYEE_ATTENDANCE, filters)
        const base = query.data?.records ?? []
        const dateFilter = selectedDate ? toIsoDate(selectedDate) : ''
        const term = filters.search.trim().toLowerCase()
        return base.filter((record) => {
            if (dateFilter && record.date !== dateFilter) return false
            if (filters.role && record.role !== filters.role) return false
            if (filters.status && record.status !== filters.status) return false
            if (term) {
                const text = `${record.employeeId} ${record.employeeName} ${record.role}`.toLowerCase()
                if (!text.includes(term)) return false
            }
            return true
        })
    }, [apiMode, query.data, filters, selectedDate])

    const roleOptions = apiMode ? (query.options?.roleOptions ?? []) : ROLE_OPTIONS
    const statusOptions = apiMode ? (query.options?.statusOptions ?? []) : STATUS_OPTIONS

    const pageCount = Math.max(1, Math.ceil(sourceRecords.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const pageRows = sourceRecords.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    const clearFilters = () => {
        setFilters(emptyFilters)
        setSelectedDate(null)
        setPage(1)
    }

    return (
        <section className='space-y-6'>
            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Employee Attendance (Read-Only)' : 'Browser sample employee attendance'}
                description={
                    apiMode
                        ? 'Joined from HR attendance and employee records in PostgreSQL. Leave Date blank to show all dates.'
                        : 'Sample employee attendance when signed out.'
                }
            />

            {apiMode && query.data?.warnings?.length > 0 && (
                <div role='status' className='rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
                    {query.data.warnings.join(' ')}
                </div>
            )}

            <AttendanceOverviewSection
                records={sourceRecords}
                groupKey='role'
                groupChartTitle='Role-wise Attendance Rate'
                weeklyTrendLabel='Employee Attendance'
                weeklyTrend={apiMode ? (query.data?.dailyTrend ?? null) : null}
                isLive={apiMode}
            />

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex flex-wrap justify-between md:items-center gap-3 mb-4'>
                    <div className='flex flex-wrap items-center gap-2'>
                        <button
                            type='button'
                            onClick={clearFilters}
                            className='bg-[#515DEF] text-white uppercase text-sm px-6 py-1.5 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                        >
                            Clear Filters
                        </button>
                        {apiMode && selectedDate && (
                            <button
                                type='button'
                                onClick={() => {
                                    setSelectedDate(null)
                                    setPage(1)
                                }}
                                className='text-sm px-4 py-1.5 border border-[#D9D9D9] rounded-lg text-[#1E1E1E] hover:bg-[#F2F4F7] cursor-pointer'
                            >
                                Show all dates
                            </button>
                        )}
                    </div>
                    {apiMode && (
                        <span className='text-xs text-[#667085]'>
                            {selectedDate ? `Filtered to ${toIsoDate(selectedDate)}` : 'Showing all recorded dates'}
                        </span>
                    )}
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
                            placeholder='Employee ID, name...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='role-filter' className='text-base font-medium text-[#808080]'>Role</label>
                        <select
                            id='role-filter'
                            value={filters.role}
                            onChange={(event) => {
                                setFilters((current) => ({ ...current, role: event.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'
                        >
                            <option value=''>All Roles</option>
                            {roleOptions.map((role) => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Date</label>
                        <div className='relative'>
                            <DatePicker
                                selected={selectedDate}
                                onChange={(d) => {
                                    setSelectedDate(d)
                                    setPage(1)
                                }}
                                dateFormat='dd/MM/yyyy'
                                isClearable
                                placeholderText='All dates'
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='status-filter' className='text-base font-medium text-[#808080]'>Status</label>
                        <select
                            id='status-filter'
                            value={filters.status}
                            onChange={(event) => {
                                setFilters((current) => ({ ...current, status: event.target.value }))
                                setPage(1)
                            }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'
                        >
                            <option value=''>All Status</option>
                            {statusOptions.map((status) => (
                                <option key={status} value={status}>{status}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Employee Attendance</h2>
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
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Employee ID</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Employee Name</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Employee Role</th>
                                    {apiMode && <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Date</th>}
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Punch In Time</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Out Time</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {apiMode && query.status === 'loading' ? (
                                    <tr>
                                        <td colSpan={apiMode ? 7 : 6} className='px-2 py-8 text-center text-[#667085]'>Loading employee attendance…</td>
                                    </tr>
                                ) : pageRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={apiMode ? 7 : 6} className='px-2 py-8 text-center text-[#667085]'>
                                            No employee attendance records match the current filters.
                                        </td>
                                    </tr>
                                ) : (
                                    pageRows.map((record) => (
                                        <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                            <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg'>{record.employeeId}</td>
                                            <td className='px-2 py-4'>{record.employeeName}</td>
                                            <td className='px-2 py-4'>{record.role}</td>
                                            {apiMode && <td className='px-2 py-4'>{record.date || '—'}</td>}
                                            <td className='px-2 py-4'>{record.punchInTime}</td>
                                            <td className='px-2 py-4'>{record.punchOutTime}</td>
                                            <td className='px-2 py-4 rounded-e-lg'>
                                                <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${statusBadgeColor[record.status] || 'bg-slate-100 text-slate-700'}`}>
                                                    {record.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <div className='flex justify-between items-center px-4'>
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
                filename='super-admin-employee-attendance'
                rows={sourceRecords}
                exportDescription={<>You are exporting {sourceRecords.length} employee attendance record{sourceRecords.length === 1 ? '' : 's'}.</>}
            />
        </section>
    )
}

export default EmployeesList
