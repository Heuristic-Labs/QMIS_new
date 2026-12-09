import React, { useEffect, useMemo, useState } from 'react'
import { Eye } from 'lucide-react'
import ExamTimeTableModal from '../../../Teacher/CreateExamSchedule/Components/ExamTimeTableModal'
import {
    buildTimetableFromSubjects,
    getExamSchedules,
    hydrateExamSchedulesFromApi,
} from '../../../Teacher/CreateExamSchedule/createExamScheduleData'
import IntegrationNotice from '../../../../Common/ui/IntegrationNotice'
import { canUseExamsApi } from '../../../../services/examsApi'
import { emptyListMessage } from '../../../../Common/listPagination'

const statusBadgeClasses = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    Draft: 'bg-slate-50 text-slate-700 border-slate-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Published: 'bg-blue-50 text-blue-700 border-blue-200',
    Denied: 'bg-rose-50 text-rose-700 border-rose-200',
}

const ExamSchedule = () => {
    const [schedules, setSchedules] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [modalExam, setModalExam] = useState(null)

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        hydrateExamSchedulesFromApi()
            .then(() => {
                if (!cancelled) {
                    setSchedules(getExamSchedules())
                    setError('')
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    setSchedules([])
                    setError(err?.message || 'Exam schedules could not be loaded.')
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase()
        if (!q) return schedules
        return schedules.filter((item) => {
            const hay = `${item.examId || ''} ${item.examName || ''} ${item.teacherName || ''} ${item.classLabel || ''}`.toLowerCase()
            return hay.includes(q)
        })
    }, [schedules, search])

    const modalTimetable = useMemo(() => {
        if (!modalExam) return null
        return buildTimetableFromSubjects(modalExam.subjects || modalExam.timelines || [])
    }, [modalExam])

    if (!canUseExamsApi()) {
        return (
            <IntegrationNotice
                state='failed'
                title='Exam schedules need the live exams API'
                description='Sign in with API mode enabled. An empty list means no exams are in the database yet.'
            />
        )
    }

    return (
        <section className='space-y-6'>
            {error ? (
                <IntegrationNotice state='failed' title='Exam schedules could not be loaded' description={error} />
            ) : null}
            <div className='bg-white rounded-2xl shadow-md p-6 border border-slate-100'>
                <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                    <div>
                        <h2 className='text-xl font-bold text-slate-900'>Examination Schedule</h2>
                        <p className='text-sm text-slate-500 mt-1'>
                            Campus exam schedules from the database. Empty when none are published yet.
                        </p>
                    </div>
                    <input
                        type='text'
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder='Search exam ID, name, teacher…'
                        className='w-full md:max-w-xs px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500'
                    />
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-6 border border-slate-100'>
                {loading ? <p className='text-sm text-slate-500 mb-3'>Loading exam schedules…</p> : null}
                <div className='overflow-x-auto'>
                    <table className='w-full text-sm text-left'>
                        <thead className='text-xs uppercase bg-slate-50 text-slate-600 font-semibold border-b border-slate-200'>
                            <tr>
                                <th className='px-4 py-3.5 rounded-s-lg'>Exam ID</th>
                                <th className='px-4 py-3.5'>Examination Title</th>
                                <th className='px-4 py-3.5'>Grade & Section</th>
                                <th className='px-4 py-3.5'>Schedule Window</th>
                                <th className='px-4 py-3.5 text-center'>Sessions</th>
                                <th className='px-4 py-3.5'>Teacher</th>
                                <th className='px-4 py-3.5'>Status</th>
                                <th className='px-4 py-3.5 text-center rounded-e-lg'>Actions</th>
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-slate-100'>
                            {filtered.map((item) => (
                                <tr key={item.id} className='hover:bg-slate-50/80 transition-colors'>
                                    <td className='px-4 py-4 font-mono font-bold text-indigo-600 whitespace-nowrap'>
                                        {item.examId || item.id}
                                    </td>
                                    <td className='px-4 py-4 font-semibold text-slate-900 max-w-xs'>
                                        {item.examName}
                                    </td>
                                    <td className='px-4 py-4 whitespace-nowrap'>
                                        <span className='px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700'>
                                            {item.classLabel || item.className || '—'}
                                        </span>
                                    </td>
                                    <td className='px-4 py-4 text-slate-600 whitespace-nowrap text-xs'>
                                        {item.startDate || '—'} → {item.endDate || '—'}
                                    </td>
                                    <td className='px-4 py-4 text-center font-semibold text-slate-700'>
                                        {(item.subjects || item.timelines || []).length}
                                    </td>
                                    <td className='px-4 py-4 text-slate-700 text-xs font-medium'>
                                        {item.teacherName || '—'}
                                    </td>
                                    <td className='px-4 py-4 whitespace-nowrap'>
                                        <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusBadgeClasses[item.approvalStatus] || statusBadgeClasses[item.status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                                            {item.approvalStatus || item.status || '—'}
                                        </span>
                                    </td>
                                    <td className='px-4 py-4 text-center whitespace-nowrap'>
                                        <button
                                            type='button'
                                            onClick={() => setModalExam(item)}
                                            className='inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 text-xs font-semibold transition'
                                        >
                                            <Eye size={13} />
                                            View Timetable
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {!loading && filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className='text-center py-10 text-slate-400 text-sm'>
                                        {emptyListMessage(schedules.length)}
                                    </td>
                                </tr>
                            ) : null}
                        </tbody>
                    </table>
                </div>
            </div>

            {modalExam ? (
                <ExamTimeTableModal
                    open={Boolean(modalExam)}
                    onClose={() => setModalExam(null)}
                    examName={`${modalExam.examName} (${modalExam.classLabel || modalExam.className || ''})`}
                    timetable={modalTimetable}
                />
            ) : null}
        </section>
    )
}

export default ExamSchedule
