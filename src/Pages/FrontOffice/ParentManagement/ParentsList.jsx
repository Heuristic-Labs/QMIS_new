import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Download, EllipsisIcon, RefreshCw } from 'lucide-react'
import Dropdown from '../../../Common/CommonComponents/Dropdown'
import ExportModal from '../../../Common/CommonComponents/ExportModal'
import EditRequestModal from '../../../Common/CommonComponents/EditRequestModal'
import { IntegrationNotice } from '../../../Common/ui'
import { isApiStudentsEnabled } from '../../../services/apiClient'
import { listStaffParentsApi } from '../../../services/parentsStaffApi'
import { getParentsList, mapStaffParentApiRowToListRow, setParentsMemory } from './parentDatabaseData'

// mapStaffParentApiRowToListRow is applied inside setParentsMemory for each API row.
void mapStaffParentApiRowToListRow

const ParentsList = () => {
    const apiMode = isApiStudentsEnabled()
    const [rows, setRows] = useState(() => getParentsList())
    const [loading, setLoading] = useState(apiMode)
    const [error, setError] = useState('')
    const [source, setSource] = useState(apiMode ? 'loading' : 'offline')
    const [exportModal, setExportModal] = useState(false)
    const [editRequestModal, setEditRequestModal] = useState(false)
    const [search, setSearch] = useState('')
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        if (!apiMode) {
            setRows([])
            setSource('offline')
            setLoading(false)
            setError('')
            return undefined
        }
        setLoading(true)
        setError('')
        setSource('loading')
        listStaffParentsApi()
            .then((apiRows) => {
                if (cancelled) return
                const mapped = setParentsMemory(apiRows)
                setRows(mapped)
                setSource('live')
            })
            .catch((err) => {
                if (cancelled) return
                setError(err?.message || 'Could not load parents from the server.')
                setRows(getParentsList())
                setSource('cached')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        if (!q) return rows
        return rows.filter((row) =>
            [row.parentName, row.studentName, row.email, row.admissionNumber, row.mobileNumber]
                .join(' ')
                .toLowerCase()
                .includes(q),
        )
    }, [rows, search])

    return (
        <section>
            <IntegrationNotice
                state={apiMode ? (source === 'live' ? 'connected' : source === 'loading' ? 'loading' : 'failed') : 'failed'}
                title={
                    apiMode
                        ? source === 'live'
                            ? 'Live campus data from API'
                            : source === 'cached'
                              ? 'Offline / cached only'
                              : 'Loading parents…'
                        : 'Parents require live API'
                }
                description={
                    apiMode
                        ? 'One row per enrolled student with guardian details from admission. Empty campus → blank list.'
                        : 'Sign in with API auth to load GET /parents. No demo parent rows are shown.'
                }
            />

            {apiMode && error && (
                <div role='alert' className='mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center justify-between gap-3'>
                    <span className='text-sm text-amber-900'>{error}</span>
                    <button
                        type='button'
                        onClick={() => setReloadKey((k) => k + 1)}
                        className='inline-flex items-center gap-1.5 rounded-lg bg-[#515DEF] px-3 py-1.5 text-xs font-semibold text-white'
                    >
                        <RefreshCw size={14} />
                        Retry live API
                    </button>
                </div>
            )}

            <div className='bg-white rounded-2xl shadow-md p-4 mt-4'>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                    <div className='flex flex-col gap-y-2 lg:col-span-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            type='text'
                            id='search'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder='Parent name, student name...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <div>
                        <h2 className='text-xl font-medium text-black'>Parents List</h2>
                        <p className='text-xs text-[#667085] mt-1'>One row per enrolled student</p>
                    </div>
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
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Profile</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Parent ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Parent Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Gender</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Email</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Mobile Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Student Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Admission Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Relation</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && (
                                <tr>
                                    <td colSpan={10} className='px-2 py-8 text-center text-[#667085]'>Loading parents…</td>
                                </tr>
                            )}
                            {!loading && filtered.length === 0 && (
                                <tr>
                                    <td colSpan={10} className='px-2 py-8 text-center text-[#667085]'>No parent records yet.</td>
                                </tr>
                            )}
                            {!loading && filtered.map((parent) => (
                                <tr key={`${parent.studentId}-${parent.parentId}`} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                    <td className='px-2 py-4 object-cover flex justify-center rounded-s-lg'>
                                        <img src={parent.profileImage} alt='' className='w-9 h-9 rounded-full object-cover' />
                                    </td>
                                    <td className='px-2 py-4'>{parent.parentId}</td>
                                    <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{parent.parentName}</td>
                                    <td className='px-2 py-4'>{parent.gender}</td>
                                    <td className='px-2 py-4'>{parent.email}</td>
                                    <td className='px-2 py-4'>{parent.mobileNumber}</td>
                                    <td className='px-2 py-4'>{parent.studentName}</td>
                                    <td className='px-2 py-4'>{parent.admissionNumber}</td>
                                    <td className='px-2 py-4'>{parent.relation}</td>
                                    <td className='px-2 py-4 text-center rounded-e-lg'>
                                        <Dropdown buttonContent={<EllipsisIcon size={16} className='text-black' />}>
                                            <NavLink
                                                to={`/front-office/view-parent/${parent.studentId}`}
                                                className='w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'
                                            >
                                                View
                                            </NavLink>
                                            <button type='button' onClick={() => setEditRequestModal(true)} className='w-full text-left p-2 hover:bg-[#515DEF] hover:text-white rounded cursor-pointer'>
                                                Edit
                                            </button>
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
                    Showing {filtered.length ? 1 : 0} to {filtered.length} of {filtered.length} entries
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] rounded-full'>
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#EDEDF5] text-[#515DEF] border border-[#E2E8F0] rounded-full'>
                        1
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] rounded-full'>
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExportModal exportModal={exportModal} setExportModal={setExportModal} />
            <EditRequestModal editRequestModal={editRequestModal} setEditRequestModal={setEditRequestModal} />
        </section>
    )
}

export default ParentsList
