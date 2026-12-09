import React, { useEffect, useMemo, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react'
import no_profile from '../../../assets/images/no-profile.png'
import ExportModal from '../../../Common/CommonComponents/ExportModal'
import { IntegrationNotice } from '../../../Common/ui'
import { frontOfficeApiOn } from '../../FrontOffice/frontOfficeStore'
import {
    FINAL_STATUSES,
    approvalStatusColor,
    finalStatusBadgeColor,
    formatOutTimeForDisplay,
    getHostelGatePasses,
    getHostelPrincipalApproval,
    hydrateHostelGatePassesFromApi,
} from '../../FrontOffice/HostelGatePass/hostelGatePassData'

const HosteGatePass = () => {
    const api = frontOfficeApiOn()
    const [fromDate, setFromDate] = useState(null)
    const [toDate, setToDate] = useState(null)
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')
    const [exportModal, setExportModal] = useState(false)
    const [records, setRecords] = useState(() => (api ? [] : []))
    const [loading, setLoading] = useState(() => api)
    const [loadError, setLoadError] = useState('')
    const [gateKeeperStatusById, setGateKeeperStatusById] = useState({})

    const gateKeeperStatusColor = {
        Verified: 'text-[#4CAF50] border-[#4CAF5033]',
        Pending: 'text-[#FF0000] border-[#FF000033]',
        'On Processing': 'text-[#FF9800] border-[#FF980033]',
    }

    const gateKeeperStatusOptions = [
        { value: 'Pending', label: 'Pending' },
        { value: 'On Processing', label: 'On Processing' },
        { value: 'Verified', label: 'Verified' },
    ]

    useEffect(() => {
        if (!api) {
            setRecords([])
            setLoading(false)
            setLoadError('')
            return undefined
        }
        let cancelled = false
        setLoading(true)
        hydrateHostelGatePassesFromApi()
            .then(() => {
                if (cancelled) return
                setRecords(getHostelGatePasses())
                setLoadError('')
            })
            .catch((error) => {
                if (cancelled) return
                setRecords([])
                setLoadError(error?.message || 'Could not load hostel gate passes.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => { cancelled = true }
    }, [api])

    const filteredRecords = useMemo(() => {
        const q = search.trim().toLowerCase()
        return records.filter((row) => {
            if (status && String(row.status || row.finalStatus || '') !== status) return false
            if (!q) return true
            return [
                row.gatePassId,
                row.id,
                row.studentName,
                row.classSection,
                row.hostel,
                row.leaveType,
            ].some((value) => String(value || '').toLowerCase().includes(q))
        })
    }, [records, search, status])

    return (
        <section className='space-y-4'>
            <IntegrationNotice
                state={api ? (loadError ? 'failed' : loading ? 'syncing' : 'connected') : 'failed'}
                title={api ? 'Connected to hostel gate passes' : 'Hostel gate pass API unavailable'}
                description={api
                    ? 'Approved hostel outing passes load from /front-office/hostel-gate-passes.'
                    : 'Sign in with Front Office API access to load live hostel outing passes. Hardcoded demo rows are not shown.'}
            />
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button
                        type='button'
                        onClick={() => {
                            setSearch('')
                            setStatus('')
                            setFromDate(null)
                            setToDate(null)
                        }}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-2 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                    <select className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full md:max-w-xs sm:max-w-full'>
                        <option value=''>From Beginning</option>
                    </select>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            id='search'
                            type='text'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder='Student, pass ID, hostel…'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='status' className='text-base font-medium text-[#808080]'>Status</label>
                        <select
                            id='status'
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {FINAL_STATUSES.map((item) => (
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
                                showMonthYearDropdown
                                scrollableMonthYearDropdown
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar
                                size={16}
                                className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none'
                            />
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
                            <Calendar
                                size={16}
                                className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none'
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Hostel Gate Pass List</h2>
                    <div className='flex gap-x-2 items-center'>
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
                <div className='flex gap-x-2 items-center my-2'>
                    <select className='px-2 py-1.5 bg-white text-[#515DEF] border border-[#515DEF] rounded-md'>
                        <option value='10'>10</option>
                        <option value='20'>20</option>
                        <option value='30'>30</option>
                    </select>
                    <span className='text-sm font-normal text-[#515DEF]'>Entries Per Page</span>
                </div>
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase text-center rounded-s-lg'>Profile</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Gate Pass ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Student Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Hostel</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Leave Type</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Out Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Return Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Parent Approval</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Principal Approval</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Gate Keeper</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Final Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={12} className='text-center py-8 text-slate-400 text-sm'>
                                        Loading hostel gate passes…
                                    </td>
                                </tr>
                            ) : filteredRecords.length === 0 ? (
                                <tr>
                                    <td colSpan={12} className='text-center py-8 text-slate-400 text-sm'>
                                        No hostel gate passes available.
                                    </td>
                                </tr>
                            ) : (
                                filteredRecords.map((row) => {
                                    const principal = getHostelPrincipalApproval(row)
                                    const parentStatus = row.parentApproval || row.parentStatus || 'Pending'
                                    const finalStatus = row.status || row.finalStatus || 'Pending'
                                    const gkStatus = gateKeeperStatusById[row.id] || row.gateKeeperStatus || 'Pending'
                                    return (
                                        <tr key={row.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                            <td className='px-2 py-4 object-cover flex justify-center rounded-s-lg'>
                                                <img src={row.profileImage || no_profile} alt='' className='w-9 h-9 rounded-full object-cover' />
                                            </td>
                                            <td className='px-2 py-4'>{row.gatePassId || row.id}</td>
                                            <td className='px-2 py-4'>{row.studentName}</td>
                                            <td className='px-2 py-4'>{row.classSection}</td>
                                            <td className='px-2 py-4'>{row.hostel}</td>
                                            <td className='px-2 py-4'>{row.leaveType}</td>
                                            <td className='px-2 py-4'>
                                                {row.outDate} {formatOutTimeForDisplay(row.outTime)}
                                            </td>
                                            <td className='px-2 py-4'>
                                                {row.returnDate} {formatOutTimeForDisplay(row.returnTime)}
                                            </td>
                                            <td className='px-2 py-4'>
                                                <span className={`font-medium whitespace-nowrap ${approvalStatusColor[parentStatus] || ''}`}>
                                                    {parentStatus}
                                                </span>
                                            </td>
                                            <td className='px-2 py-4'>
                                                <span className={`font-medium whitespace-nowrap ${approvalStatusColor[principal] || ''}`}>
                                                    {principal}
                                                </span>
                                            </td>
                                            <td className='px-2 py-4'>
                                                <select
                                                    value={gkStatus}
                                                    onChange={(e) => setGateKeeperStatusById((prev) => ({ ...prev, [row.id]: e.target.value }))}
                                                    className={`text-sm font-medium border rounded-md px-2 py-1 w-full ${gateKeeperStatusColor[gkStatus] || ''}`}
                                                >
                                                    {gateKeeperStatusOptions.map((option) => (
                                                        <option key={option.value} value={option.value}>
                                                            {option.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className='px-2 py-4 rounded-e-lg'>
                                                <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${finalStatusBadgeColor[finalStatus] || ''}`}>
                                                    {finalStatus}
                                                </span>
                                            </td>
                                        </tr>
                                    )
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>
                    Showing {filteredRecords.length ? 1 : 0} to {filteredRecords.length} of {records.length} entries
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer'>
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#EDEDF5] text-[#515DEF] hover:bg-[#515DEF] hover:text-white border border-[#E2E8F0] rounded-full cursor-pointer'>
                        1
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer'>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExportModal exportModal={exportModal} setExportModal={setExportModal} />
        </section>
    )
}

export default HosteGatePass
