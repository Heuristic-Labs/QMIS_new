import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
    hydrateHomeFunFromApi,
    getHomeFunItems,
    formatTotalSubmissions,
    HOME_FUN_UPDATED_EVENT,
} from '../../Teacher/StudentDeliverables/HomeFun/homeFunData'
import {
    hydrateStudyMaterialsFromApi,
    getStudyMaterials,
} from '../../Teacher/StudentDeliverables/StudyMaterials/studyMaterialsData'

const StudentLMS = () => {
    const [homeFun, setHomeFun] = useState([])
    const [materials, setMaterials] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [tab, setTab] = useState('home-fun')

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                await Promise.all([hydrateHomeFunFromApi(), hydrateStudyMaterialsFromApi()])
                if (cancelled) return
                setHomeFun(getHomeFunItems())
                setMaterials(getStudyMaterials())
            } catch (err) {
                if (!cancelled) setError(err?.message || 'LMS data could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        const refresh = () => {
            setHomeFun(getHomeFunItems())
            setMaterials(getStudyMaterials())
        }
        window.addEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        return () => {
            cancelled = true
            window.removeEventListener(HOME_FUN_UPDATED_EVENT, refresh)
        }
    }, [])

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase()
        if (tab === 'materials') {
            return materials.filter((row) => {
                if (!q) return true
                return [row.title, row.subject, row.className, row.section, row.teacherName]
                    .join(' ')
                    .toLowerCase()
                    .includes(q)
            })
        }
        return homeFun.filter((row) => {
            if (!q) return true
            return [row.assignmentTitle || row.title, row.subject, row.className, row.section, row.teacherName, row.assessmentType]
                .join(' ')
                .toLowerCase()
                .includes(q)
        })
    }, [tab, homeFun, materials, search])

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4 space-y-3'>
                <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                    <div>
                        <h2 className='text-xl font-semibold text-slate-900'>Student LMS</h2>
                        <p className='text-sm text-[#667085] mt-1'>
                            Live Home Fun and study materials assigned to students.
                        </p>
                    </div>
                    <NavLink
                        to='/teacher/student-deliverables/home-fun'
                        className='text-sm font-semibold text-[#515DEF] hover:underline'
                    >
                        Open teacher Home Fun →
                    </NavLink>
                </div>
                {error ? <p className='text-sm text-rose-600'>{error}</p> : null}
                <div className='flex flex-wrap gap-2'>
                    <button
                        type='button'
                        onClick={() => setTab('home-fun')}
                        className={`text-sm px-3 py-1.5 rounded-md border ${tab === 'home-fun' ? 'bg-[#515DEF] text-white border-[#515DEF]' : 'border-[#D9D9D9] text-slate-700'}`}
                    >
                        Home Fun ({homeFun.length})
                    </button>
                    <button
                        type='button'
                        onClick={() => setTab('materials')}
                        className={`text-sm px-3 py-1.5 rounded-md border ${tab === 'materials' ? 'bg-[#515DEF] text-white border-[#515DEF]' : 'border-[#D9D9D9] text-slate-700'}`}
                    >
                        Study materials ({materials.length})
                    </button>
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder='Search title, class, teacher…'
                        className='text-sm border border-[#D9D9D9] rounded-md px-3 py-1.5 min-w-[14rem]'
                    />
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                {loading ? (
                    <p className='text-sm text-slate-500'>Loading LMS…</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {(tab === 'home-fun'
                                    ? ['Title', 'Type', 'Class', 'Subject', 'Teacher', 'Status', 'Submissions']
                                    : ['Title', 'Class', 'Subject', 'Teacher', 'Status']
                                ).map((label) => (
                                    <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className='px-2 py-6 text-center text-slate-400'>
                                        No {tab === 'home-fun' ? 'Home Fun' : 'study material'} records yet.
                                    </td>
                                </tr>
                            ) : tab === 'home-fun' ? (
                                rows.map((row) => (
                                    <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                        <td className='px-2 py-3 font-medium text-slate-800'>{row.assignmentTitle || row.title || '—'}</td>
                                        <td className='px-2 py-3'>{row.assessmentType || row.type || '—'}</td>
                                        <td className='px-2 py-3'>
                                            {row.className || '—'}
                                            {row.section ? `-${row.section}` : ''}
                                        </td>
                                        <td className='px-2 py-3'>{row.subject || '—'}</td>
                                        <td className='px-2 py-3'>{row.teacherName || '—'}</td>
                                        <td className='px-2 py-3'>{row.status || '—'}</td>
                                        <td className='px-2 py-3'>{formatTotalSubmissions(row)}</td>
                                    </tr>
                                ))
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                        <td className='px-2 py-3 font-medium text-slate-800'>{row.title || '—'}</td>
                                        <td className='px-2 py-3'>
                                            {row.className || '—'}
                                            {row.section ? `-${row.section}` : ''}
                                        </td>
                                        <td className='px-2 py-3'>{row.subject || '—'}</td>
                                        <td className='px-2 py-3'>{row.teacherName || '—'}</td>
                                        <td className='px-2 py-3'>{row.status || '—'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    )
}

export default StudentLMS
