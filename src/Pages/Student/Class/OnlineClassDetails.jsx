import React, { useEffect, useMemo, useState } from 'react'
import { useActiveStudent } from '../../../context/ActiveStudentContext'
import {
    getOnlineClasses,
    hydrateOnlineClassesFromApi,
    statusBadgeColor,
    subscribeOnlineClasses,
} from '../../Teacher/OnlineClass/onlineClassData'
import { canUseAcademicsApi } from '../../../services/academicsApi'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import ListPagination, { PageSizeSelect } from '../../../Common/CommonComponents/ListPagination'
import { useListPagination } from '../../../Common/useListPagination'
import { emptyListMessage } from '../../../Common/listPagination'
import PlacementAwaitingNotice from './Components/PlacementAwaitingNotice'

const classKey = (value) => String(value || '').trim().toLowerCase().replace(/^(grade|class)\s+/, '')

const OnlineClassDetails = () => {
    const { activeStudent } = useActiveStudent()
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(() => canUseAcademicsApi())
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [status, setStatus] = useState('')

    useEffect(() => {
        const unsubscribe = subscribeOnlineClasses(() => setRows(getOnlineClasses()))
        hydrateOnlineClassesFromApi()
            .then(() => setError(''))
            .catch((err) => setError(err?.message || 'Could not load online classes.'))
            .finally(() => {
                setRows(getOnlineClasses())
                setLoading(false)
            })
        return unsubscribe
    }, [])

    const filtered = useMemo(() => {
        const studentClass = classKey(activeStudent?.className)
        const studentSection = String(activeStudent?.section || '').trim().toUpperCase()
        const q = search.trim().toLowerCase()
        return rows.filter((row) => {
            if (studentClass && classKey(row.className) !== studentClass) return false
            if (studentSection && String(row.section || '').trim().toUpperCase() !== studentSection) return false
            if (status && row.status !== status) return false
            if (q) {
                const hay = `${row.onlineClassId} ${row.topic} ${row.subject} ${row.teacherName}`.toLowerCase()
                if (!hay.includes(q)) return false
            }
            return true
        })
    }, [rows, activeStudent?.className, activeStudent?.section, search, status])

    const pagination = useListPagination(filtered, { resetKey: `${search}|${status}|${activeStudent?.id || ''}` })

    if (!activeStudent?.section) {
        return (
            <section>
                <PlacementAwaitingNotice studentName={activeStudent?.name} featureLabel='online classes' />
            </section>
        )
    }

    return (
        <section>
            {!canUseAcademicsApi() ? (
                <IntegrationNotice
                    state='failed'
                    title='Online classes need the live API'
                    description='Sign in with API mode enabled to load scheduled online classes for this student.'
                    className='mb-4'
                />
            ) : null}
            {error ? (
                <IntegrationNotice state='failed' title='Online classes could not be loaded' description={error} className='mb-4' />
            ) : null}

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            id='search'
                            type='text'
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                            placeholder='Topic, subject, teacher…'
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
                            <option value='Scheduled'>Scheduled</option>
                            <option value='Completed'>Completed</option>
                        </select>
                    </div>
                    <button
                        type='button'
                        onClick={() => {
                            setSearch('')
                            setStatus('')
                        }}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-2 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer self-end'
                    >
                        Clear Filters
                    </button>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <h2 className='text-xl font-medium text-black mb-4'>Online Class List</h2>
                {loading ? <p className='text-sm text-[#667085] mb-3'>Loading…</p> : null}
                <PageSizeSelect pagination={pagination} className='my-2' />
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap'>
                            <tr>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Teacher</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Topic</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Platform</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pagination.rows.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className='px-2 py-8 text-center text-[#667085]'>{emptyListMessage(rows.length)}</td>
                                </tr>
                            ) : (
                                pagination.rows.map((row) => (
                                    <tr key={row.id} className='border-b text-[#667085] border-[#f2f4f7]'>
                                        <td className='px-2 py-4'>{row.className}{row.section ? `-${row.section}` : ''}</td>
                                        <td className='px-2 py-4'>{row.subject}</td>
                                        <td className='px-2 py-4'>{row.teacherName || '—'}</td>
                                        <td className='px-2 py-4'>{row.topic}</td>
                                        <td className='px-2 py-4'>{row.date}</td>
                                        <td className='px-2 py-4'>{row.startTime} – {row.endTime}</td>
                                        <td className='px-2 py-4'>
                                            {row.meetingLink ? (
                                                <a href={row.meetingLink} target='_blank' rel='noreferrer' className='text-[#515DEF] underline'>
                                                    {row.meetingPlatform || 'Join'}
                                                </a>
                                            ) : (row.meetingPlatform || '—')}
                                        </td>
                                        <td className='px-2 py-4'>
                                            <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${statusBadgeColor[row.status] || ''}`}>
                                                {row.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <ListPagination pagination={pagination} />
        </section>
    )
}

export default OnlineClassDetails
