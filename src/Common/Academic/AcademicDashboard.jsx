import React, { useEffect, useMemo, useState } from 'react'
import {
    EnterpriseKpiCard,
    EnterpriseBreakdownCard,
    EnterpriseBarChart,
    EnterpriseDonutChart,
} from '../ui'
import {
    Trophy,
    ClipboardCheck,
    AlertCircle,
    ArrowRight,
    Users,
    Sparkles,
    BookOpen,
    Calendar,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getProfileLabel } from '../../Pages/Authentication/profileOptions'
import {
    hydrateEnrolledStudentsFromApi,
    getAllEnrolledStudents,
} from '../StudentDatabase/enrolledStudentsData'
import { isApiStudentsEnabled } from '../../services/apiClient'
import { canUseExamsApi, listExamsApi, listMarksBatchesApi, mapExamFromApi } from '../../services/examsApi'
import { canUseLessonPlansApi, listLessonPlansApi } from '../../services/lessonPlansApi'
import { listEscalationsApi, canUseEscalationsApi } from '../../services/escalationApi'
import {
    getAcademicSomRecords,
    hydrateRecognitionFromApi,
    RECOGNITION_SOM_EVENT,
} from '../Recognition/recognitionData'
import { listAttendanceApi } from '../../services/attendanceApi'
import { hydrateHomeFunFromApi, getHomeFunItems } from '../../Pages/Teacher/StudentDeliverables/HomeFun/homeFunData'

const todayIso = () => {
    const now = new Date()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${now.getFullYear()}-${month}-${day}`
}

const rolePaths = (role) => {
    if (role === 'teacher') {
        return {
            marks: '/teacher/student-evaluation/mark-entry',
            recognition: '/teacher/star-ratings/som-matrix',
            students: '/teacher/user-management/students-list',
            attendance: '/teacher/attendance/class-attendance',
            lessonPlans: '/teacher/lesson-plan/my-lesson-plan',
            announcements: '/teacher/announcement',
            analytics: '/teacher/student-evaluation/analytics',
            homeFun: '/teacher/student-deliverables/home-fun',
        }
    }
    if (role === 'principal') {
        return {
            marks: '/principal/mark-entry-approval',
            recognition: '/principal/star-ratings/star-of-month',
            students: '/principal/user-management/student-database',
            attendance: '/principal/attendance/my-attendance',
            lessonPlans: '/principal/academic/teacher-allocation',
            announcements: '/principal/announcement',
            analytics: '/principal/student-evaluation/analytics',
            homeFun: '/principal/lms/student-lms',
        }
    }
    return {
        marks: '/coordinator/student-evaluation/mark-entry',
        recognition: '/coordinator/star-ratings/star-of-month',
        students: '/coordinator/user-management/student-database',
        attendance: '/coordinator/attendance/class-attendance',
        lessonPlans: '/coordinator/lesson-plan-approval',
        announcements: '/coordinator/announcement',
        analytics: '/coordinator/student-evaluation/analytics',
        homeFun: '/coordinator/student-deliverables/home-fun',
    }
}

const AcademicDashboard = ({ role = 'coordinator' }) => {
    const { name: authName } = useAuth()
    const roleLabel = getProfileLabel(role)
    const displayName = authName || roleLabel
    const paths = rolePaths(role)

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [students, setStudents] = useState([])
    const [exams, setExams] = useState([])
    const [batches, setBatches] = useState([])
    const [lessonPlans, setLessonPlans] = useState([])
    const [escalations, setEscalations] = useState([])
    const [homeFunCount, setHomeFunCount] = useState(0)
    const [attendance, setAttendance] = useState({ present: 0, absent: 0, total: 0, rate: null, label: '' })
    const [somTick, setSomTick] = useState(0)

    useEffect(() => {
        const refresh = () => setSomTick((n) => n + 1)
        window.addEventListener(RECOGNITION_SOM_EVENT, refresh)
        return () => window.removeEventListener(RECOGNITION_SOM_EVENT, refresh)
    }, [])

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                if (isApiStudentsEnabled()) await hydrateEnrolledStudentsFromApi().catch(() => {})
                await hydrateRecognitionFromApi().catch(() => {})

                const roster = getAllEnrolledStudents()
                if (cancelled) return
                setStudents(roster)

                const settled = await Promise.allSettled([
                    canUseExamsApi() ? listExamsApi() : Promise.resolve([]),
                    canUseExamsApi()
                        ? listMarksBatchesApi(role === 'teacher' ? { mine: true } : {})
                        : Promise.resolve([]),
                    canUseLessonPlansApi()
                        ? listLessonPlansApi(role === 'teacher' ? { mine: true } : {})
                        : Promise.resolve([]),
                    canUseEscalationsApi()
                        ? listEscalationsApi('received').catch(() => listEscalationsApi('mine'))
                        : Promise.resolve([]),
                    hydrateHomeFunFromApi().then(() => getHomeFunItems()).catch(() => []),
                ])
                if (cancelled) return

                const value = (i, fallback = []) =>
                    settled[i].status === 'fulfilled' ? settled[i].value : fallback

                setExams((value(0) || []).map(mapExamFromApi))
                setBatches(Array.isArray(value(1)) ? value(1) : [])
                setLessonPlans(Array.isArray(value(2)) ? value(2) : [])
                setEscalations(Array.isArray(value(3)) ? value(3) : [])
                setHomeFunCount((value(4) || []).length)

                // Sample today's attendance for the largest class section on campus.
                const byClass = {}
                roster.forEach((row) => {
                    const className = String(row.className || '').trim()
                    const section = String(row.section || '').trim()
                    if (!className) return
                    const key = `${className}|${section}`
                    byClass[key] = (byClass[key] || 0) + 1
                })
                const top = Object.entries(byClass).sort((a, b) => b[1] - a[1])[0]
                if (top) {
                    const [className, section = ''] = top[0].split('|')
                    try {
                        const rows = await listAttendanceApi({
                            date: todayIso(),
                            className,
                            section,
                            session: 'FN',
                            roster: true,
                        })
                        if (cancelled) return
                        const list = Array.isArray(rows) ? rows : []
                        const present = list.filter((row) =>
                            ['Present', 'Late', 'OD', 'Half Day'].includes(String(row.status || '')),
                        ).length
                        const absent = list.filter((row) =>
                            ['Absent', 'Leave'].includes(String(row.status || '')),
                        ).length
                        const total = list.length
                        setAttendance({
                            present,
                            absent,
                            total,
                            rate: total ? Math.round((present / total) * 1000) / 10 : null,
                            label: section ? `${className}-${section}` : className,
                        })
                    } catch {
                        if (!cancelled) {
                            setAttendance({ present: 0, absent: 0, total: 0, rate: null, label: '' })
                        }
                    }
                }
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Dashboard could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [role])

    const classBreakdown = useMemo(() => {
        const counts = {}
        students.forEach((row) => {
            const label = row.className || 'Unassigned'
            counts[label] = (counts[label] || 0) + 1
        })
        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8)
            .map(([label, value], index) => ({
                label,
                level: Math.max(1, 4 - Math.floor(index / 2)),
                value: String(value),
            }))
    }, [students])

    const pendingBatches = useMemo(
        () =>
            batches.filter((row) => {
                const status = String(row.status || '').toLowerCase()
                return status.includes('draft') || status.includes('pending') || status.includes('submitted')
            }),
        [batches],
    )

    const pendingPlans = useMemo(
        () =>
            lessonPlans.filter((row) => {
                const status = String(row.status || row.approvalStatus || '').toLowerCase()
                return !status || status.includes('pending') || status.includes('draft') || status.includes('submitted')
            }),
        [lessonPlans],
    )

    const openEscalations = useMemo(
        () =>
            escalations.filter((row) => {
                const status = String(row.status || '').toLowerCase()
                return status && !['closed', 'resolved', 'rejected'].includes(status)
            }),
        [escalations],
    )

    const subjectBars = useMemo(() => {
        const bySubject = {}
        batches.forEach((batch) => {
            const subject = String(batch.subject || 'General').trim() || 'General'
            const entries = Array.isArray(batch.entries) ? batch.entries : []
            const scored = entries.filter((e) => !e.absent && e.marks != null && batch.maxMarks)
            if (!scored.length) return
            const avg =
                scored.reduce((sum, e) => sum + (Number(e.marks) / Number(batch.maxMarks)) * 100, 0) /
                scored.length
            if (!bySubject[subject]) bySubject[subject] = []
            bySubject[subject].push(avg)
        })
        const entries = Object.entries(bySubject)
            .map(([name, values]) => ({
                name,
                avg: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
            }))
            .sort((a, b) => b.avg - a.avg)
            .slice(0, 6)
        return {
            categories: entries.map((e) => e.name),
            data: entries.map((e) => e.avg),
        }
    }, [batches])

    const ratingDonut = useMemo(() => {
        const scored = []
        batches.forEach((batch) => {
            const entries = Array.isArray(batch.entries) ? batch.entries : []
            entries.forEach((entry) => {
                if (entry.absent || entry.marks == null || !batch.maxMarks) return
                scored.push((Number(entry.marks) / Number(batch.maxMarks)) * 100)
            })
        })
        if (!scored.length) {
            return [
                { name: 'No marks yet', value: 100, color: '#94A3B8' },
            ]
        }
        const above = scored.filter((n) => n >= 90).length
        const mid = scored.filter((n) => n >= 80 && n < 90).length
        const below = scored.filter((n) => n < 80).length
        const total = scored.length
        return [
            { name: 'Above Average (≥ 90%)', value: Math.round((above / total) * 1000) / 10, color: '#1E40AF' },
            { name: 'Average (80% - 89%)', value: Math.round((mid / total) * 1000) / 10, color: '#60A5FA' },
            { name: 'Below Average (< 80%)', value: Math.round((below / total) * 1000) / 10, color: '#94A3B8' },
        ]
    }, [batches])

    const somRecords = useMemo(() => {
        void somTick
        return getAcademicSomRecords().slice(0, 4)
    }, [somTick])

    const attendanceValue =
        attendance.rate != null ? `${attendance.rate}%` : loading ? '…' : 'No roster'
    const attendanceChange =
        attendance.total > 0
            ? `${attendance.present} Present · ${attendance.absent} Absent${attendance.label ? ` · ${attendance.label}` : ''}`
            : 'Mark attendance to populate'

    return (
        <div className='space-y-6 pb-6 font-inter'>
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Academic Overview
                        </h1>
                        <span className='rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100'>
                            {roleLabel}
                        </span>
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Welcome back, <span className='font-semibold text-slate-700'>{displayName}</span>.
                        Live pulse across enrolments, attendance, exams, and recognition.
                        {error ? <span className='text-rose-600'> {error}</span> : null}
                    </p>
                </div>
                <NavLink
                    to={paths.analytics}
                    className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition self-start'
                >
                    Open analytics
                </NavLink>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title='Enrolled Students'
                    value={loading ? '…' : String(students.length)}
                    change={`${classBreakdown.length} class groups`}
                    isPositive={true}
                    context='Campus roster in your scope'
                />
                <EnterpriseKpiCard
                    title="Today's Sample Attendance"
                    value={attendanceValue}
                    change={attendanceChange}
                    isPositive={attendance.rate == null || attendance.rate >= 90}
                    context={`FN · ${todayIso()}`}
                />
                <EnterpriseKpiCard
                    title='Pending Lesson Plans'
                    value={loading ? '…' : String(pendingPlans.length)}
                    change={`${lessonPlans.length} total`}
                    isPositive={pendingPlans.length === 0}
                    context='Awaiting review or still draft'
                />
                <EnterpriseKpiCard
                    title='Exam / Marks Queue'
                    value={loading ? '…' : String(pendingBatches.length)}
                    change={`${exams.length} exams · ${batches.length} batches`}
                    isPositive={pendingBatches.length === 0}
                    context='Draft / pending / submitted batches'
                />
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2'>
                    <EnterpriseBarChart
                        title='Subject Performance Average (%)'
                        categories={subjectBars.categories.length ? subjectBars.categories : ['No marks']}
                        data={subjectBars.data.length ? subjectBars.data : [0]}
                        barColor='#93C5FD'
                        height={230}
                        unit='%'
                    />
                </div>
                <div className='lg:col-span-1'>
                    <EnterpriseBreakdownCard
                        title='Enrolment by Class'
                        items={
                            classBreakdown.length
                                ? classBreakdown
                                : [{ label: 'No students yet', level: 1, value: '0' }]
                        }
                    />
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <EnterpriseDonutChart
                    title='Student Performance Rating Distribution'
                    data={ratingDonut}
                    height={230}
                />

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <Users size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Campus Operations Snapshot</h3>
                        </div>
                    </div>
                    <div className='grid grid-cols-2 gap-3 text-xs'>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/70 p-3'>
                            <p className='text-slate-500'>Open escalations</p>
                            <p className='text-lg font-bold text-slate-900 mt-1'>{openEscalations.length}</p>
                        </div>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/70 p-3'>
                            <p className='text-slate-500'>Home Fun items</p>
                            <p className='text-lg font-bold text-slate-900 mt-1'>{homeFunCount}</p>
                        </div>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/70 p-3'>
                            <p className='text-slate-500'>Exams on record</p>
                            <p className='text-lg font-bold text-slate-900 mt-1'>{exams.length}</p>
                        </div>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/70 p-3'>
                            <p className='text-slate-500'>SOM winners logged</p>
                            <p className='text-lg font-bold text-slate-900 mt-1'>{somRecords.length}</p>
                        </div>
                    </div>
                    <div className='mt-4 flex flex-wrap gap-2'>
                        <NavLink to={paths.students} className='text-xs font-semibold text-blue-600 hover:underline'>Students</NavLink>
                        <NavLink to={paths.attendance} className='text-xs font-semibold text-blue-600 hover:underline'>Attendance</NavLink>
                        <NavLink to={paths.homeFun} className='text-xs font-semibold text-blue-600 hover:underline'>LMS / Home Fun</NavLink>
                        <NavLink to={paths.announcements} className='text-xs font-semibold text-blue-600 hover:underline'>Announcements</NavLink>
                    </div>
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <ClipboardCheck size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Pending Mark Evaluations</h3>
                        </div>
                        <NavLink to={paths.marks} className='text-xs font-semibold text-blue-600 hover:underline'>
                            Open Tracker
                        </NavLink>
                    </div>
                    <div className='space-y-3'>
                        {pendingBatches.length === 0 ? (
                            <p className='text-xs text-slate-500'>No pending mark batches right now.</p>
                        ) : (
                            pendingBatches.slice(0, 5).map((batch) => (
                                <div key={batch.id} className='flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs'>
                                    <div>
                                        <p className='font-semibold text-slate-800'>
                                            {batch.className || 'Class'}
                                            {batch.section ? `-${batch.section}` : ''} · {batch.subject || 'Subject'}
                                        </p>
                                        <p className='text-slate-400 mt-0.5'>
                                            {batch.examName || 'Exam'} · {batch.status || 'Pending'}
                                        </p>
                                    </div>
                                    <span className='rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-700'>
                                        {batch.teacherName || 'Teacher'}
                                    </span>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <Trophy size={16} className='text-amber-500' />
                            <h3 className='text-sm font-semibold text-slate-900'>Academic Star Ratings & Recognition</h3>
                        </div>
                        <NavLink to={paths.recognition} className='text-xs font-semibold text-amber-700 hover:underline'>
                            Open workspace
                        </NavLink>
                    </div>
                    <div className='space-y-3 text-xs'>
                        {somRecords.length === 0 ? (
                            <p className='text-slate-500'>No Star of the Month records on the server yet.</p>
                        ) : (
                            <div className='grid grid-cols-2 gap-2'>
                                {somRecords.map((record) => (
                                    <div key={record.id || record.studentId || record.studentName} className='rounded-lg bg-slate-50 p-2 border border-slate-100'>
                                        <div className='flex items-center justify-between'>
                                            <span className='font-bold text-slate-800 truncate'>
                                                {record.classKey || record.classSection || 'Class'}
                                            </span>
                                            <span className='text-[10px] text-emerald-600 font-semibold'>
                                                {record.score ?? record.gpa ?? '—'}
                                            </span>
                                        </div>
                                        <p className='text-slate-600 font-medium truncate text-[11px] mt-0.5'>
                                            {record.studentName || 'Student'}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className='rounded-xl border border-amber-100 bg-amber-50/50 p-3 flex items-start gap-2'>
                            <Sparkles size={14} className='text-amber-600 mt-0.5' />
                            <p className='text-[11px] text-slate-600'>
                                Recognition pulls from the campus SOM config when available. Empty means nothing has been nominated yet — not sample data.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                <div className='flex items-center gap-2 border-b border-slate-100 pb-3 mb-3'>
                    <AlertCircle size={16} className='text-blue-600' />
                    <h3 className='text-sm font-semibold text-slate-900'>Quick Links</h3>
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs'>
                    {[
                        { to: paths.marks, icon: ClipboardCheck, label: 'Marks & approval', hint: `${pendingBatches.length} pending` },
                        { to: paths.lessonPlans, icon: BookOpen, label: 'Lesson plans / allocation', hint: `${pendingPlans.length} pending plans` },
                        { to: paths.recognition, icon: Trophy, label: 'Recognition', hint: `${somRecords.length} SOM rows` },
                        { to: paths.analytics, icon: Calendar, label: 'Performance analytics', hint: 'Live exam scores' },
                    ].map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            className='flex items-center justify-between rounded-xl bg-slate-50 hover:bg-blue-50/60 p-3 transition border border-slate-100'
                        >
                            <div className='flex items-center gap-2.5'>
                                <item.icon size={16} className='text-blue-600' />
                                <div>
                                    <p className='font-semibold text-slate-800'>{item.label}</p>
                                    <p className='text-[11px] text-slate-400'>{item.hint}</p>
                                </div>
                            </div>
                            <ArrowRight size={14} className='text-slate-400' />
                        </NavLink>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default AcademicDashboard
