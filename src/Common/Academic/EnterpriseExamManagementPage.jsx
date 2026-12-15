import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Calendar,
    CalendarDays,
    CheckCircle2,
    Download,
    Plus,
    Search,
    Award,
    BookOpen,
    Users,
    ChevronRight,
    Printer,
    Building2,
    ShieldAlert,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { canUseExamsApi, listExamsApi, mapExamFromApi } from '../../services/examsApi'
import {
    getExamHallDuties,
    hydrateExamHallDutiesFromApi,
} from '../ExamHallDuty/examHallDutyData'

/** Reference grading bands only — not invented campus results. */
export const GRADING_SCALE = [
    { grade: 'A1', range: '91% – 100%', gradePoint: '10.0', remark: 'Outstanding Academic Performance', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    { grade: 'A2', range: '81% – 90%', gradePoint: '9.0', remark: 'Excellent Mastery of Competencies', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
    { grade: 'B1', range: '71% – 80%', gradePoint: '8.0', remark: 'Very Good Conceptual Understanding', badge: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
    { grade: 'B2', range: '61% – 70%', gradePoint: '7.0', remark: 'Good Academic Progress', badge: 'bg-cyan-100 text-cyan-800 border-cyan-200' },
    { grade: 'C1', range: '51% – 60%', gradePoint: '6.0', remark: 'Fair & Satisfactory Achievement', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
    { grade: 'C2', range: '41% – 50%', gradePoint: '5.0', remark: 'Average Attainment Standard', badge: 'bg-orange-100 text-orange-800 border-orange-200' },
    { grade: 'D', range: '33% – 40%', gradePoint: '4.0', remark: 'Marginal Pass Threshold', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
    { grade: 'E', range: 'Below 33%', gradePoint: '0.0', remark: 'Remedial / Essential Repeat Required', badge: 'bg-red-100 text-red-800 border-red-200' },
]

/** @deprecated Prefer live exams API — kept empty for older imports. */
export const EXAMINATION_TERMS = []
/** @deprecated Prefer campus subject masters — kept empty. */
export const SUBJECT_BLUEPRINTS = []
/** @deprecated Prefer exam-hall-duties collection — kept empty. */
export const INVIGILATION_DUTIES = []

const scheduleCreatePath = (role) => {
    if (role === 'principal' || role === 'director' || role === 'admin' || role === 'superadmin') {
        return '/principal/examination-timetable'
    }
    if (role === 'coordinator') return '/coordinator/student-evaluation/exam-schedule/create'
    return '/teacher/student-evaluation/exam-schedule'
}

const hallDutyPath = (role) => {
    if (role === 'coordinator') return '/coordinator/exam-hall-duty'
    if (role === 'teacher') return '/teacher/exam-hall-duty'
    return '/principal/examination-timetable'
}

const mapExamToCard = (exam) => {
    const papers = Array.isArray(exam.timelines) ? exam.timelines.length : 0
    return {
        id: exam.id || exam.examId,
        code: exam.examTypeName || exam.examType || exam.examId || 'EXAM',
        title: exam.name || exam.examName || 'Examination',
        term: exam.examType || '—',
        academicYear: exam.academicYear || '—',
        applicableClasses: [exam.className, exam.section].filter(Boolean).join(' ') || '—',
        startDate: exam.startDate || '—',
        endDate: exam.endDate || '—',
        marksEntryDeadline: '—',
        resultDate: '—',
        status: exam.status || 'Scheduled',
        totalPapers: papers,
        marksEnteredPapers: 0,
    }
}

const EnterpriseExamManagementPage = ({ roleOverride }) => {
    const navigate = useNavigate()
    const { role: authRole } = useAuth() || {}
    const activeRole = String(roleOverride || authRole || 'teacher').toLowerCase()
    const isTeacher = activeRole === 'teacher'
    const canCreateExam = ['coordinator', 'principal', 'director', 'admin', 'superadmin'].includes(activeRole)

    const [activeTab, setActiveTab] = useState('schedules')
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('ALL')
    const [classFilter, setClassFilter] = useState('ALL')
    const [actionNotice, setActionNotice] = useState('')
    const [examRows, setExamRows] = useState([])
    const [dutyRows, setDutyRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setLoadError('')
            try {
                let exams = []
                if (canUseExamsApi()) {
                    const rows = await listExamsApi({})
                    exams = (Array.isArray(rows) ? rows : []).map(mapExamFromApi).map(mapExamToCard)
                }
                await hydrateExamHallDutiesFromApi().catch(() => false)
                const duties = getExamHallDuties()
                if (!cancelled) {
                    setExamRows(exams)
                    setDutyRows(Array.isArray(duties) ? duties : [])
                }
            } catch (err) {
                if (!cancelled) {
                    setExamRows([])
                    setDutyRows([])
                    setLoadError(err?.message || 'Examination schedules could not be loaded.')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [])

    const filteredExams = useMemo(() => {
        return examRows.filter((e) => {
            if (statusFilter !== 'ALL' && e.status !== statusFilter) return false
            if (classFilter !== 'ALL' && !String(e.applicableClasses).includes(classFilter)) return false
            if (searchTerm.trim()) {
                const q = searchTerm.toLowerCase()
                return (
                    String(e.title).toLowerCase().includes(q)
                    || String(e.code).toLowerCase().includes(q)
                    || String(e.term).toLowerCase().includes(q)
                )
            }
            return true
        })
    }, [examRows, statusFilter, classFilter, searchTerm])

    const termCount = examRows.length
    const paperTotals = examRows.reduce(
        (acc, exam) => {
            acc.total += Number(exam.totalPapers) || 0
            acc.entered += Number(exam.marksEnteredPapers) || 0
            return acc
        },
        { total: 0, entered: 0 },
    )
    const evalPct =
        paperTotals.total > 0 ? Math.round((paperTotals.entered / paperTotals.total) * 100) : null

    const flashNotice = (message) => {
        setActionNotice(message)
        setTimeout(() => setActionNotice(''), 4000)
    }

    return (
        <section className='space-y-6 pb-10 font-sans'>
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2.5'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Examinations & Academic Assessment
                        </h1>
                        {isTeacher ? (
                            <span className='px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold'>
                                Teacher View
                            </span>
                        ) : null}
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Live examination records from the campus exams API, plus hall duties when assigned.
                        Create and approve schedules on the examination timetable screens.
                    </p>
                </div>

                <div className='flex items-center gap-2.5 flex-wrap'>
                    <button
                        type='button'
                        onClick={() => {
                            if (!termCount) {
                                flashNotice('No examination schedule is available to export yet.')
                                return
                            }
                            flashNotice('Use the examination timetable list to print or export a schedule.')
                            navigate(scheduleCreatePath(activeRole).replace(/\/create$/, ''))
                        }}
                        className='inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer'
                    >
                        <Download size={14} /> Open timetable list
                    </button>
                    {canCreateExam ? (
                        <button
                            type='button'
                            onClick={() => navigate(scheduleCreatePath(activeRole))}
                            className='inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer'
                        >
                            <Plus size={14} /> Schedule Examination
                        </button>
                    ) : (
                        <span className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold'>
                            <ShieldAlert size={13} className='text-slate-400' />
                            View Only
                        </span>
                    )}
                </div>
            </div>

            {actionNotice ? (
                <div className='p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2'>
                    <CheckCircle2 size={16} className='text-emerald-600 shrink-0' />
                    <span>{actionNotice}</span>
                </div>
            ) : null}
            {loadError ? <p role='alert' className='text-xs text-rose-600'>{loadError}</p> : null}
            {loading ? <p className='text-xs text-slate-500'>Loading examination records…</p> : null}

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
                <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-1.5'>
                    <div className='flex items-center justify-between text-slate-500'>
                        <span className='text-xs font-semibold'>Scheduled exams</span>
                        <CalendarDays size={18} className='text-blue-600' />
                    </div>
                    <p className='text-2xl font-bold tracking-tight text-slate-900'>
                        {termCount > 0 ? termCount : '—'}
                    </p>
                    <p className='text-[11px] text-slate-500'>
                        {termCount > 0 ? 'From campus exams API' : 'No examinations yet'}
                    </p>
                </div>
                <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-1.5'>
                    <div className='flex items-center justify-between text-slate-500'>
                        <span className='text-xs font-semibold'>Timeline papers</span>
                        <BookOpen size={18} className='text-indigo-600' />
                    </div>
                    <p className='text-2xl font-bold tracking-tight text-slate-900'>
                        {paperTotals.total > 0 ? paperTotals.total : '—'}
                    </p>
                    <p className={`text-[11px] font-semibold ${evalPct != null ? 'text-emerald-600' : 'text-slate-500'}`}>
                        {evalPct != null ? `${evalPct}% marks entered (when linked)` : 'No papers scheduled'}
                    </p>
                </div>
                <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-1.5'>
                    <div className='flex items-center justify-between text-slate-500'>
                        <span className='text-xs font-semibold'>Hall duties</span>
                        <Users size={18} className='text-purple-600' />
                    </div>
                    <p className='text-2xl font-bold tracking-tight text-slate-900'>
                        {dutyRows.length > 0 ? dutyRows.length : '—'}
                    </p>
                    <p className='text-[11px] text-slate-500'>From exam-hall-duties collection</p>
                </div>
                <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs space-y-1.5'>
                    <div className='flex items-center justify-between text-slate-500'>
                        <span className='text-xs font-semibold'>Passing threshold</span>
                        <Award size={18} className='text-amber-600' />
                    </div>
                    <p className='text-2xl font-bold tracking-tight text-slate-900'>33.0% Minimum</p>
                    <p className='text-[11px] text-slate-500'>Institutional grading band D</p>
                </div>
            </div>

            <div className='border-b border-slate-200 flex items-center space-x-2 sm:space-x-4 overflow-x-auto text-xs font-semibold'>
                {[
                    ['schedules', Calendar, 'Examination schedules'],
                    ['grading', Award, 'Grading scale'],
                    ['duties', Building2, 'Invigilation duties'],
                ].map(([key, TabIcon, label]) => (
                    <button
                        key={key}
                        type='button'
                        onClick={() => setActiveTab(key)}
                        className={`py-3 px-3.5 border-b-2 transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                            activeTab === key
                                ? 'border-blue-600 text-blue-700 font-bold bg-blue-50/30'
                                : 'border-transparent text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <TabIcon size={15} /> {label}
                    </button>
                ))}
            </div>

            {activeTab === 'schedules' && (
                <div className='space-y-4'>
                    <div className='rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3'>
                        <div className='relative flex-1 max-w-sm'>
                            <Search size={14} className='absolute left-3 top-1/2 -translate-y-1/2 text-slate-400' />
                            <input
                                type='text'
                                placeholder='Search examination…'
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className='w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500'
                            />
                        </div>
                        <div className='flex items-center gap-2.5 flex-wrap'>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className='px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none'
                            >
                                <option value='ALL'>All statuses</option>
                                <option value='draft'>draft</option>
                                <option value='submitted'>submitted</option>
                                <option value='published'>published</option>
                                <option value='Scheduled'>Scheduled</option>
                            </select>
                            <select
                                value={classFilter}
                                onChange={(e) => setClassFilter(e.target.value)}
                                className='px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none'
                            >
                                <option value='ALL'>All classes</option>
                                <option value='10'>Class 10</option>
                                <option value='12'>Class 12</option>
                            </select>
                        </div>
                    </div>

                    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                        {filteredExams.length === 0 ? (
                            <div className='md:col-span-2 lg:col-span-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center'>
                                <p className='text-sm font-semibold text-slate-800'>No examination records yet</p>
                                <p className='mt-1 text-xs text-slate-500'>
                                    Create schedules on the examination timetable workspace — they appear here from the exams API.
                                </p>
                            </div>
                        ) : null}
                        {filteredExams.map((exam) => (
                            <div
                                key={exam.id}
                                className='rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4'
                            >
                                <div className='space-y-2.5'>
                                    <div className='flex items-center justify-between gap-2'>
                                        <span className='font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md'>
                                            {exam.code}
                                        </span>
                                        <span className='px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 text-slate-700 border-slate-200'>
                                            {exam.status}
                                        </span>
                                    </div>
                                    <h3 className='font-bold text-slate-900 text-sm leading-snug'>{exam.title}</h3>
                                    <p className='text-xs text-slate-500'>
                                        Scope: <span className='font-semibold text-slate-700'>{exam.applicableClasses}</span>
                                    </p>
                                    <div className='space-y-1.5 pt-2 text-xs border-t border-slate-100'>
                                        <div className='flex items-center justify-between text-slate-600'>
                                            <span>Exam window:</span>
                                            <span className='font-semibold text-slate-800'>{exam.startDate} to {exam.endDate}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className='pt-3 border-t border-slate-100 flex items-center justify-between'>
                                    <div className='text-[11px] text-slate-500'>
                                        Timelines: <span className='font-bold text-slate-800'>{exam.totalPapers}</span>
                                    </div>
                                    <button
                                        type='button'
                                        onClick={() => navigate(scheduleCreatePath(activeRole).replace(/\/create$/, ''))}
                                        className='text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer'
                                    >
                                        Open timetable <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'grading' && (
                <div className='rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4'>
                    <div>
                        <h3 className='text-sm font-bold text-slate-900'>Institutional grading standards</h3>
                        <p className='text-xs text-slate-500 mt-0.5'>Reference bands used across mark entry.</p>
                    </div>
                    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2'>
                        {GRADING_SCALE.map((item) => (
                            <div key={item.grade} className='rounded-xl border border-slate-200/80 bg-white p-4 space-y-2 shadow-2xs'>
                                <div className='flex items-center justify-between'>
                                    <span className={`px-2.5 py-1 rounded-lg text-sm font-black border ${item.badge}`}>
                                        Grade {item.grade}
                                    </span>
                                    <span className='font-mono text-xs font-bold text-slate-700'>GP: {item.gradePoint}</span>
                                </div>
                                <div className='text-xs font-bold text-slate-900'>{item.range}</div>
                                <p className='text-[11px] text-slate-500 leading-snug'>{item.remark}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'duties' && (
                <div className='rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs space-y-4'>
                    <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
                        <div>
                            <h3 className='text-sm font-bold text-slate-900'>Invigilation duty roster</h3>
                            <p className='text-xs text-slate-500 mt-0.5'>From the exam-hall-duties academics collection.</p>
                        </div>
                        <button
                            type='button'
                            onClick={() => navigate(hallDutyPath(activeRole))}
                            className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer'
                        >
                            <Printer size={14} /> Manage hall duties
                        </button>
                    </div>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        {dutyRows.length === 0 ? (
                            <div className='md:col-span-2 rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center'>
                                <p className='text-sm font-semibold text-slate-800'>No hall duties assigned</p>
                                <p className='mt-1 text-xs text-slate-500'>Assign duties on the Exam Hall Duty workspace.</p>
                            </div>
                        ) : (
                            dutyRows.map((duty) => (
                                <div key={duty.id || duty.dutyId} className='p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2'>
                                    <div className='flex items-center justify-between'>
                                        <h4 className='font-bold text-slate-900 text-xs'>
                                            {[duty.buildingName, duty.hallNumber].filter(Boolean).join(' · ') || duty.examName || 'Hall duty'}
                                        </h4>
                                        <span className='text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md'>
                                            {duty.examDate || '—'}
                                        </span>
                                    </div>
                                    <div className='text-xs space-y-1 text-slate-600'>
                                        <p>Invigilator: <span className='font-bold text-slate-800'>{duty.teacherName || '—'}</span></p>
                                        <p>Class: <span className='font-semibold text-slate-700'>{[duty.className, duty.section].filter(Boolean).join(' ') || '—'}</span></p>
                                        <p>Session: <span className='font-semibold text-slate-700'>{duty.session || duty.examStartTime || '—'}</span></p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </section>
    )
}

export default EnterpriseExamManagementPage
