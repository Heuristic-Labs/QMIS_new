import React, { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download, EllipsisIcon } from 'lucide-react'
import Dropdown from '../../../../Common/CommonComponents/Dropdown'
import ExportModal from '../../../../Common/CommonComponents/ExportModal'
import { getAtrRecords, hydrateFromApi, upsertCapaRecord, decideAtrReport, DEPARTMENTS, ATR_STATUSES, statusBadgeColor } from './atrData'

const ActionTakenReports = () => {
    const location = useLocation()
    const [records, setRecords] = useState(() => getAtrRecords())
    const [fromDate, setFromDate] = useState(new Date())
    const [toDate, setToDate] = useState(new Date())
    const [exportModal, setExportModal] = useState(false)
    const [atrError, setAtrError] = useState('')
    const [atrSaving, setAtrSaving] = useState(false)
    const [decisionId, setDecisionId] = useState('')
    const [decisionRemark, setDecisionRemark] = useState('')

    const recordAtr = async (event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const observationId = String(data.get('observationId') || '').trim()
        const actionTaken = String(data.get('actionTaken') || '').trim()
        if (!observationId || !actionTaken) {
            setAtrError('Observation id and action taken are required.')
            return
        }
        setAtrSaving(true)
        const result = await upsertCapaRecord({
            observationId,
            auditNumber: String(data.get('auditNumber') || '').trim(),
            department: 'Academic',
            title: actionTaken,
            dueDate: '',
        })
        setAtrSaving(false)
        if (!result?.success) {
            setAtrError(result?.message || 'Action taken report was not saved.')
            return
        }
        setAtrError('')
        setRecords(getAtrRecords())
        event.currentTarget.reset()
    }

    useEffect(() => {
        let cancelled = false
        hydrateFromApi().finally(() => {
            if (!cancelled) setRecords(getAtrRecords())
        })
        return () => { cancelled = true }
    }, [location.pathname])

    return (
        <section>
            <form onSubmit={recordAtr} className='bg-white rounded-2xl shadow-md p-4 mb-4 grid md:grid-cols-4 gap-3'>
                <h2 className='md:col-span-4 text-lg font-medium'>Record action taken report</h2>
                <p className='md:col-span-4 text-sm text-[#667085]'>Accept sets Approved and keeps the remark and server time. Decline needs a remark and sets Rejected. An empty remark is not saved.</p>
                <select value={decisionId} onChange={(event) => setDecisionId(event.target.value)} className='border rounded-md px-2 py-2 text-sm'>
                    <option value=''>Submitted report</option>
                    {records.filter((row) => row.status === 'Submitted').map((row) => (
                        <option key={row.id} value={row.id}>{row.atrNumber} · {row.observationId}</option>
                    ))}
                </select>
                <input value={decisionRemark} onChange={(event) => setDecisionRemark(event.target.value)} placeholder='Decision remark' className='border rounded-md px-2 py-2 text-sm md:col-span-2' />
                <div className='flex gap-2'>
                    <button type='button' className='bg-[#4CAF50] text-white text-sm rounded-md px-3 cursor-pointer' onClick={async () => {
                        const result = await decideAtrReport(decisionId, { decision: 'accept', remark: decisionRemark })
                        if (!result.success) { setAtrError(result.message); return }
                        setAtrError('')
                        setDecisionRemark('')
                        setDecisionId('')
                        setRecords(getAtrRecords())
                    }}>Accept</button>
                    <button type='button' className='bg-[#FF0000] text-white text-sm rounded-md px-3 cursor-pointer' onClick={async () => {
                        const result = await decideAtrReport(decisionId, { decision: 'decline', remark: decisionRemark })
                        if (!result.success) { setAtrError(result.message); return }
                        setAtrError('')
                        setDecisionRemark('')
                        setDecisionId('')
                        setRecords(getAtrRecords())
                    }}>Decline</button>
                </div>
                {atrError && <p role='alert' className='md:col-span-4 text-sm text-[#FF0000]'>{atrError}</p>}
                <input name='observationId' placeholder='Observation id' className='border rounded-md px-2 py-2 text-sm' />
                <input name='auditNumber' placeholder='Audit number' className='border rounded-md px-2 py-2 text-sm' />
                <input name='actionTaken' placeholder='Action taken' className='border rounded-md px-2 py-2 text-sm' />
                <button type='submit' disabled={atrSaving} className='bg-[#515DEF] text-white text-sm rounded-md cursor-pointer disabled:opacity-60'>{atrSaving ? 'Saving…' : 'Save report'}</button>
            </form>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <p className='text-sm text-[#667085] mb-4'>
                    Review actions actually performed by employees after RCA approval.
                </p>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button type='button' className='bg-[#515DEF] text-white uppercase text-sm px-6 py-1.5 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'>
                        Clear Filters
                    </button>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input type='text' id='search' placeholder='ATR number, observation ID...' className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full' />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='department-filter' className='text-base font-medium text-[#808080]'>Department</label>
                        <select id='department-filter' className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {DEPARTMENTS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='status-filter' className='text-base font-medium text-[#808080]'>Status</label>
                        <select id='status-filter' className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'>
                            <option value=''>All</option>
                            {ATR_STATUSES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Date From</label>
                        <div className='relative w-full'>
                            <DatePicker
                                selected={fromDate}
                                onChange={(date) => setFromDate(date)}
                                isClearable
                                showMonthYearDropdown
                                scrollableMonthYearDropdown
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>Date To</label>
                        <div className='relative'>
                            <DatePicker
                                selected={toDate}
                                onChange={(date) => setToDate(date)}
                                isClearable
                                showMonthYearDropdown
                                scrollableMonthYearDropdown
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Action Taken Reports</h2>
                    <button
                        type='button'
                        onClick={() => setExportModal(true)}
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                    >
                        <Download size={16} />
                        Export
                    </button>
                </div>
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right min-w-[1000px]'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>ATR Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Observation ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Audit Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Department</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Assigned To</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Report To</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Status</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Submitted By</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Submitted On</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Decision</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.map((record) => (
                                <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                    <td className='px-2 py-4 font-medium text-[#515DEF] rounded-s-lg whitespace-nowrap'>{record.atrNumber}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.observationId}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.auditNumber}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.department}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.assignedTo}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.reportTo}</td>
                                    <td className='px-2 py-4'>
                                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${statusBadgeColor[record.status]}`}>
                                            {record.status}
                                        </span>
                                    </td>
                                    <td className='px-2 py-4 whitespace-nowrap'>{record.submittedBy}</td>
                                    <td className='px-2 py-4 whitespace-nowrap'>
                                        {record.submittedOn}
                                        <span className='block text-xs text-[#808080]'>{record.submittedOnTime}</span>
                                    </td>
                                    <td className='px-2 py-4 whitespace-nowrap'>
                                        {record.decisionRemark || record.verification?.superAdminRemarks || '—'}
                                        <span className='block text-xs text-[#808080]'>{record.serverUpdatedAt || ''}</span>
                                    </td>
                                    <td className='px-2 py-4 text-center rounded-e-lg'>
                                        <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                            <NavLink
                                                to={`/process-auditor/corrective-actions/action-taken-reports/view/${record.id}`}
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

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>
                    Showing 1 to {records.length} of {records.length} entries
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer'>
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#515DEF] text-white border border-[#515DEF] rounded-full cursor-pointer'>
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

export default ActionTakenReports
