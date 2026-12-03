import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download, EllipsisIcon, RefreshCw } from 'lucide-react'
import mo_user from '../../../../assets/images/no-profile.png'
import Dropdown from '../../../../Common/CommonComponents/Dropdown'
import ExportModal from '../../../../Common/CommonComponents/ExportModal'
import { IntegrationNotice } from '../../../../Common/ui'
import { canUseEmployeeDirectoryApi, loadEmployeeDirectory } from '../../../../services/employeeDirectoryApi'
import { DEPARTMENTS, EMPLOYEES_LIST, ROUTE_BASE } from './employeeDatabaseData'

const PAGE_SIZE = 10

const parseLooseDate = (value) => {
    if (!value || value === '—') return null
    const direct = new Date(value)
    if (!Number.isNaN(direct.getTime())) return direct
    const parts = String(value).match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
    if (!parts) return null
    const parsed = new Date(Number(parts[3]), Number(parts[2]) - 1, Number(parts[1]))
    return Number.isNaN(parsed.getTime()) ? null : parsed
}

const EmployeesList = () => {
    const apiMode = canUseEmployeeDirectoryApi()
    const [reloadKey, setReloadKey] = useState(0)
    const [dirState, setDirState] = useState({ key: -1, status: 'idle', records: [], warnings: [], error: '' })
    const [fromDate, setFromDate] = useState(null)
    const [toDate, setToDate] = useState(null)
    const [exportModal, setExportModal] = useState(false)
    const [search, setSearch] = useState('')
    const [departmentFilter, setDepartmentFilter] = useState('')
    const [page, setPage] = useState(1)

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        loadEmployeeDirectory()
            .then(({ records, warnings }) => {
                if (!cancelled) setDirState({ key: reloadKey, status: 'ready', records, warnings, error: '' })
            })
            .catch((error) => {
                if (!cancelled) {
                    setDirState({
                        key: reloadKey,
                        status: 'error',
                        records: [],
                        warnings: [],
                        error: error?.status === 403
                            ? 'You do not have access to the employee records.'
                            : error?.message || 'Could not load employees.',
                    })
                }
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const current = dirState.key === reloadKey
    const status = !apiMode ? 'idle' : current ? dirState.status : 'loading'
    const employees = useMemo(
        () => (apiMode ? dirState.records.map((entry) => entry.row) : EMPLOYEES_LIST),
        [apiMode, dirState.records],
    )
    const departmentOptions = useMemo(() => {
        if (!apiMode) return DEPARTMENTS
        return [...new Set(employees.map((e) => e.department).filter((v) => v && v !== '—'))].sort()
    }, [apiMode, employees])

    const filteredEmployees = useMemo(() => {
        const query = search.trim().toLowerCase()
        const fromTime = fromDate ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate()).getTime() : null
        const toTime = toDate ? new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999).getTime() : null

        return employees.filter((employee) => {
            if (departmentFilter && employee.department !== departmentFilter) return false
            if (query) {
                const haystack = `${employee.employeeId} ${employee.name} ${employee.department} ${employee.role} ${employee.email}`.toLowerCase()
                if (!haystack.includes(query)) return false
            }
            if (fromTime != null || toTime != null) {
                const dob = parseLooseDate(employee.dateOfBirth)
                if (!dob) return false
                const t = dob.getTime()
                if (fromTime != null && t < fromTime) return false
                if (toTime != null && t > toTime) return false
            }
            return true
        })
    }, [employees, search, departmentFilter, fromDate, toDate])

    const pageCount = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE))
    const currentPage = Math.min(page, pageCount)
    const pageRows = filteredEmployees.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

    const clearFilters = () => {
        setSearch('')
        setDepartmentFilter('')
        setFromDate(null)
        setToDate(null)
        setPage(1)
    }

    return (
        <section className='space-y-6'>
            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Employee Directory (HR + User Creation)' : 'Browser sample employee directory'}
                description={
                    apiMode
                        ? 'Records merge HR employees and campus user logins from PostgreSQL.'
                        : 'Sample directory when signed out.'
                }
            />

            {apiMode && dirState.warnings.length > 0 && (
                <div role='status' className='rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
                    {dirState.warnings.join(' ')}
                </div>
            )}

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <div className='flex flex-wrap items-center gap-2'>
                        <button type='button' onClick={clearFilters} className='bg-[#515DEF] text-white uppercase text-sm px-6 py-2 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'>Clear Filters</button>
                        {apiMode && (
                            <button
                                type='button'
                                onClick={() => setReloadKey((k) => k + 1)}
                                disabled={status === 'loading'}
                                className='inline-flex items-center gap-2 border border-[#D9D9D9] text-sm px-4 py-2 rounded-lg text-[#1E1E1E] hover:bg-[#F2F4F7] cursor-pointer disabled:opacity-60'
                            >
                                <RefreshCw size={15} className={status === 'loading' ? 'animate-spin' : ''} />
                                Refresh
                            </button>
                        )}
                    </div>
                </div>
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-6 mt-3'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='emp-search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input id='emp-search' type='text' value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder='Employee ID, name...' className='text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full' />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='emp-dept' className='text-base font-medium text-[#808080]'>Department</label>
                        <select id='emp-dept' value={departmentFilter} onChange={(e) => { setDepartmentFilter(e.target.value); setPage(1) }} className='text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'>
                            <option value=''>All</option>
                            {departmentOptions.map((department) => (
                                <option key={department} value={department}>{department}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>DOB From</label>
                        <div className='relative'>
                            <DatePicker selected={fromDate} onChange={(d) => { setFromDate(d); setPage(1) }} isClearable showMonthYearDropdown scrollableMonthYearDropdown placeholderText='DOB from' className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none' />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>DOB To</label>
                        <div className='relative'>
                            <DatePicker selected={toDate} onChange={(d) => { setToDate(d); setPage(1) }} isClearable showMonthYearDropdown scrollableMonthYearDropdown placeholderText='DOB to' className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none' />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <div>
                        <h2 className='text-xl font-medium text-black'>Employee List</h2>
                        <p className='text-sm text-[#667085] mt-1'>All employees across departments in the ERP.</p>
                    </div>
                    <button type='button' onClick={() => setExportModal(true)} className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'>
                        <Download size={16} />
                        Export
                    </button>
                </div>

                {status === 'error' ? (
                    <div role='alert' className='rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3'>
                        <p className='text-sm text-red-800'>{dirState.error}</p>
                        <button type='button' onClick={() => setReloadKey((k) => k + 1)} className='rounded-lg bg-[#515DEF] px-4 py-2 text-xs font-semibold text-white cursor-pointer'>
                            Retry
                        </button>
                    </div>
                ) : (
                    <div className='relative overflow-x-auto'>
                        <table className='w-full text-sm text-left'>
                            <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                                <tr>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Profile</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Employee ID</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Name</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Department</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Role</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Gender</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Email</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Mobile Number</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Date Of Birth</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Qualification</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Experience</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Status</th>
                                    <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {status === 'loading' ? (
                                    <tr>
                                        <td colSpan={13} className='px-2 py-8 text-center text-[#667085]'>Loading employees…</td>
                                    </tr>
                                ) : pageRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={13} className='px-2 py-8 text-center text-[#667085]'>No employees found.</td>
                                    </tr>
                                ) : (
                                    pageRows.map((employee) => (
                                        <tr key={employee.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                            <td className='px-2 py-4 flex justify-center rounded-s-lg'>
                                                <img src={employee.profileImage || mo_user} alt='' className='w-9 h-9 rounded-full object-cover' />
                                            </td>
                                            <td className='px-2 py-4'>{employee.employeeId}</td>
                                            <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{employee.name}</td>
                                            <td className='px-2 py-4'>{employee.department}</td>
                                            <td className='px-2 py-4'>{employee.role}</td>
                                            <td className='px-2 py-4'>{employee.gender}</td>
                                            <td className='px-2 py-4'>{employee.email}</td>
                                            <td className='px-2 py-4'>{employee.mobileNumber}</td>
                                            <td className='px-2 py-4'>{employee.dateOfBirth}</td>
                                            <td className='px-2 py-4'>{employee.qualification}</td>
                                            <td className='px-2 py-4'>{employee.experience}</td>
                                            <td className='px-2 py-4'>{employee.status || 'Active'}</td>
                                            <td className='px-2 py-4 text-center rounded-e-lg'>
                                                <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                                    <NavLink to={`${ROUTE_BASE}/view/${encodeURIComponent(employee.id)}`} className='block w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'>View</NavLink>
                                                </Dropdown>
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
                    {status === 'loading' || filteredEmployees.length === 0
                        ? 'Showing 0 entries'
                        : `Showing ${(currentPage - 1) * PAGE_SIZE + 1} to ${(currentPage - 1) * PAGE_SIZE + pageRows.length} of ${filteredEmployees.length} entries`}
                </p>
                <div className='flex items-center gap-x-2'>
                    <button type='button' disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'><ChevronLeft size={16} /></button>
                    <span className='text-sm text-[#515DEF]'>{currentPage} / {pageCount}</span>
                    <button type='button' disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'><ChevronRight size={16} /></button>
                </div>
            </div>

            <ExportModal
                exportModal={exportModal}
                setExportModal={setExportModal}
                filename='super-admin-employees'
                rows={filteredEmployees.map((e) => ({
                    employeeId: e.employeeId,
                    name: e.name,
                    department: e.department,
                    role: e.role,
                    email: e.email,
                    mobileNumber: e.mobileNumber,
                    status: e.status || 'Active',
                }))}
                exportDescription={<>You are exporting {filteredEmployees.length} record{filteredEmployees.length === 1 ? '' : 's'}.</>}
            />
        </section>
    )
}

export default EmployeesList
