import React, { useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
    hydrateHomeFunFromApi,
    getHomeFunItems,
    HOME_FUN_UPDATED_EVENT,
} from '../../Teacher/StudentDeliverables/HomeFun/homeFunData'
import {
    hydrateStudyMaterialsFromApi,
    getStudyMaterials,
    STUDY_MATERIALS_UPDATED_EVENT,
} from '../../Teacher/StudentDeliverables/StudyMaterials/studyMaterialsData'
import { canUseLessonPlansApi, listLessonPlansApi } from '../../../services/lessonPlansApi'

const TeacherLMS = () => {
    const [homeFun, setHomeFun] = useState([])
    const [materials, setMaterials] = useState([])
    const [lessonPlans, setLessonPlans] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                await Promise.all([hydrateHomeFunFromApi(), hydrateStudyMaterialsFromApi()])
                const plans = canUseLessonPlansApi()
                    ? await listLessonPlansApi().catch(() => [])
                    : []
                if (cancelled) return
                setHomeFun(getHomeFunItems())
                setMaterials(getStudyMaterials())
                setLessonPlans(Array.isArray(plans) ? plans : [])
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Teacher LMS could not be loaded.')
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
        window.addEventListener(STUDY_MATERIALS_UPDATED_EVENT, refresh)
        return () => {
            cancelled = true
            window.removeEventListener(HOME_FUN_UPDATED_EVENT, refresh)
            window.removeEventListener(STUDY_MATERIALS_UPDATED_EVENT, refresh)
        }
    }, [])

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase()
        const combined = [
            ...homeFun.map((row) => ({
                id: `hf-${row.id}`,
                taskType: row.assessmentType || row.type || 'Homework',
                teacherName: row.teacherName || '—',
                className: row.className || '—',
                section: row.section || '',
                subject: row.subject || '—',
                title: row.assignmentTitle || row.title || '—',
                status: row.status || '—',
                source: 'Home Fun',
            })),
            ...materials.map((row) => ({
                id: `sm-${row.id}`,
                taskType: 'Study Material',
                teacherName: row.teacherName || '—',
                className: row.className || '—',
                section: row.section || '',
                subject: row.subject || '—',
                title: row.title || '—',
                status: row.status || '—',
                source: 'Study Materials',
            })),
            ...lessonPlans.map((row) => ({
                id: `lp-${row.id}`,
                taskType: 'Lesson Plan',
                teacherName: row.teacherName || row.createdByName || '—',
                className: row.className || '—',
                section: row.section || '',
                subject: row.subject || '—',
                title: row.title || row.topic || 'Lesson plan',
                status: row.status || row.approvalStatus || '—',
                source: 'Lesson Plans',
            })),
        ]
        if (!q) return combined
        return combined.filter((row) =>
            [row.teacherName, row.className, row.section, row.subject, row.title, row.taskType, row.source]
                .join(' ')
                .toLowerCase()
                .includes(q),
        )
    }, [homeFun, materials, lessonPlans, search])

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4 space-y-3'>
                <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                    <div>
                        <h2 className='text-xl font-semibold text-slate-900'>Teacher LMS</h2>
                        <p className='text-sm text-[#667085] mt-1'>
                            Live assignments, study materials, and lesson plans created by teachers.
                        </p>
                    </div>
                    <NavLink
                        to='/principal/academic/teacher-allocation'
                        className='text-sm font-semibold text-[#515DEF] hover:underline'
                    >
                        Teacher allocation →
                    </NavLink>
                </div>
                {error ? <p className='text-sm text-rose-600'>{error}</p> : null}
                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder='Search teacher, class, subject…'
                    className='text-sm border border-[#D9D9D9] rounded-md px-3 py-1.5 min-w-[14rem]'
                />
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                {loading ? (
                    <p className='text-sm text-slate-500'>Loading teacher LMS…</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['Teacher', 'Task', 'Class', 'Subject', 'Title', 'Status', 'Source'].map((label) => (
                                    <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className='px-2 py-6 text-center text-slate-400'>
                                        No teacher LMS records yet.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                        <td className='px-2 py-3 font-medium text-slate-800'>{row.teacherName}</td>
                                        <td className='px-2 py-3'>{row.taskType}</td>
                                        <td className='px-2 py-3'>
                                            {row.className}
                                            {row.section ? `-${row.section}` : ''}
                                        </td>
                                        <td className='px-2 py-3'>{row.subject}</td>
                                        <td className='px-2 py-3'>{row.title}</td>
                                        <td className='px-2 py-3'>{row.status}</td>
                                        <td className='px-2 py-3'>{row.source}</td>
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

export default TeacherLMS
