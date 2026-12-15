import React, { useEffect, useMemo, useState } from 'react'
import {
    Users,
    AlertCircle,
    ArrowRight,
    Trophy,
    Calendar,
    BookOpen,
    ClipboardCheck,
    Search,
    MessageSquare,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { EnterpriseKpiCard } from '../../../Common/ui'
import BiometricDashboardPanel from '../../../Common/Attendance/BiometricDashboardPanel'
import { useTeacherAssignments } from '../../../Common/Teacher/useTeacherAssignments'
import {
    hydrateEnrolledStudentsFromApi,
    getAllEnrolledStudents,
} from '../../../Common/StudentDatabase/enrolledStudentsData'
import { isApiStudentsEnabled } from '../../../services/apiClient'
import { listAttendanceApi } from '../../../services/attendanceApi'
import { canUseExamsApi, listMarksBatchesApi } from '../../../services/examsApi'
import { getAcademicSomRecords, RECOGNITION_SOM_EVENT } from '../../../Common/Recognition/recognitionData'
const todayIso = () => {
    const now = new Date()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    return `${now.getFullYear()}-${month}-${day}`
}

const weekdayName = () =>
    new Date().toLocaleDateString('en-US', { weekday: 'long' })

const classSectionLabel = (row) => {
    const className = String(row.className || '').trim()
    const section = String(row.section || '').trim()
    if (!className) return ''
    return section ? `${className}-${section}` : className
}

const initials = (name) =>
    String(name || '')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('') || '?'

const TeacherDashboard = () => {
    const { name: authName } = useAuth()
    const assignments = useTeacherAssignments()
    const teacherName = authName || assignments.profile.name || 'Teacher'

    const primaryAssignment = useMemo(() => {
        const rows = assignments.assignments || []
        return rows.find((row) => row.isClassTeacher) || rows[0] || null
    }, [assignments.assignments])

    const primaryLabel = primaryAssignment ? classSectionLabel(primaryAssignment) : ''

    const [students, setStudents] = useState([])
    const [studentsLoading, setStudentsLoading] = useState(true)
    const [attendance, setAttendance] = useState({ present: 0, absent: 0, total: 0, rate: null })
    const [pendingMarks, setPendingMarks] = useState(0)
    const [searchQuery, setSearchQuery] = useState('')
    const [somRevision, setSomRevision] = useState(0)

    useEffect(() => {
        const refresh = () => setSomRevision((value) => value + 1)
        window.addEventListener(RECOGNITION_SOM_EVENT, refresh)
        return () => window.removeEventListener(RECOGNITION_SOM_EVENT, refresh)
    }, [])

    useEffect(() => {
        if (!assignments.ready) return undefined
        let cancelled = false
        const load = async () => {
            setStudentsLoading(true)
            try {
                if (isApiStudentsEnabled()) await hydrateEnrolledStudentsFromApi()
                const all = getAllEnrolledStudents()
                const scoped = all.filter((row) => assignments.studentInScope(row))
                if (!cancelled) setStudents(scoped)
            } catch {
                if (!cancelled) setStudents([])
            } finally {
                if (!cancelled) setStudentsLoading(false)
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [assignments.ready, assignments.assignments])

    useEffect(() => {
        if (!primaryAssignment?.className) {
            setAttendance({ present: 0, absent: 0, total: 0, rate: null })
            return undefined
        }
        let cancelled = false
        listAttendanceApi({
            date: todayIso(),
            className: primaryAssignment.className,
            section: primaryAssignment.section || '',
            session: 'FN',
            roster: true,
        })
            .then((rows) => {
                if (cancelled) return
                const list = Array.isArray(rows) ? rows : []
                const present = list.filter((row) =>
                    ['Present', 'Late', 'OD', 'Half Day'].includes(String(row.status || row.attendanceStatus || '')),
                ).length
                const absent = list.filter((row) =>
                    ['Absent', 'Leave'].includes(String(row.status || row.attendanceStatus || '')),
                ).length
                const total = list.length
                const rate = total ? Math.round((present / total) * 1000) / 10 : null
                setAttendance({ present, absent, total, rate })
            })
            .catch(() => {
                if (!cancelled) setAttendance({ present: 0, absent: 0, total: 0, rate: null })
            })
        return () => {
            cancelled = true
        }
    }, [primaryAssignment])

    useEffect(() => {
        if (!canUseExamsApi()) {
            setPendingMarks(0)
            return undefined
        }
        let cancelled = false
        listMarksBatchesApi({ mine: true })
            .then((rows) => {
                if (cancelled) return
                const list = Array.isArray(rows) ? rows : []
                setPendingMarks(
                    list.filter((row) => {
                        const status = String(row.status || '').toLowerCase()
                        return status.includes('draft') || status.includes('pending') || status.includes('submitted')
                    }).length,
                )
            })
            .catch(() => {
                if (!cancelled) setPendingMarks(0)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const rosterStudents = useMemo(() => {
        if (!primaryAssignment || !primaryLabel) return students
        return students.filter((row) => assignments.matchesClassSection(row, primaryLabel))
    }, [students, primaryAssignment, primaryLabel, assignments])

    const biometricStudentKeys = useMemo(() => {
        const keys = []
        students.forEach((row) => {
            ;[row.admissionNumber, row.admissionNo, row.erpCode, row.id, row.name].forEach((value) => {
                const text = String(value || '').trim()
                if (text) keys.push(text)
            })
        })
        return keys
    }, [students])

    const filteredStudents = useMemo(() => {
        const query = searchQuery.toLowerCase().trim()
        if (!query) return rosterStudents
        return rosterStudents.filter(
            (s) =>
                String(s.name || '').toLowerCase().includes(query) ||
                String(s.rollNumber || '').toLowerCase().includes(query) ||
                String(s.admissionNumber || '').toLowerCase().includes(query) ||
                String(s.id || '').toLowerCase().includes(query),
        )
    }, [rosterStudents, searchQuery])

    const classSomWinner = useMemo(() => {
        void somRevision
        if (!primaryLabel) return null
        const records = getAcademicSomRecords()
        return (
            records.find((r) => {
                const key = String(r.classKey || r.classSection || '').trim()
                return key && (key === primaryLabel || key.toLowerCase() === primaryLabel.toLowerCase())
            }) || null
        )
    }, [primaryLabel, somRevision])

    const todayPeriods = useMemo(() => {
        const day = weekdayName()
        const weekly = assignments.weeklyFromTimetables
        if (!weekly?.hasData) return []
        return (weekly.timeSlots || [])
            .map((slot) => {
                const cell = weekly.schedule?.[slot.label]?.[day]
                if (!cell?.subject) return null
                return {
                    label: slot.label,
                    subject: cell.subject,
                    className: cell.className || primaryLabel || '—',
                }
            })
            .filter(Boolean)
    }, [assignments.weeklyFromTimetables, primaryLabel])

    const attendanceValue =
        attendance.rate != null
            ? `${attendance.rate}%`
            : attendance.total
              ? '—'
              : 'No roster'
    const attendanceChange =
        attendance.total > 0
            ? `${attendance.present} Present · ${attendance.absent} Absent`
            : 'Mark class attendance when ready'

    return (
        <div className='space-y-6 pb-8 font-inter'>
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2 flex-wrap'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Teacher Dashboard
                        </h1>
                        {primaryLabel ? (
                            <span className='rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100'>
                                {primaryLabel}
                            </span>
                        ) : null}
                        {primaryAssignment?.isClassTeacher ? (
                            <span className='rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-100'>
                                Class Teacher
                            </span>
                        ) : null}
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Welcome back, <span className='font-semibold text-slate-700'>{teacherName}</span>.
                        {!assignments.ready
                            ? ' Loading your allocations…'
                            : assignments.emptyReason
                              ? ` ${assignments.emptyReason}`
                              : ` Scoped to ${assignments.classSections.join(', ') || 'your allocated classes'}.`}
                    </p>
                </div>

                <div className='flex items-center gap-2'>
                    <NavLink
                        to='/teacher/attendance/class-attendance'
                        className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition'
                    >
                        <ClipboardCheck size={14} /> Mark Attendance
                    </NavLink>
                </div>
            </div>

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title={primaryLabel ? `${primaryLabel} Students` : 'Assigned Students'}
                    value={studentsLoading ? '…' : `${rosterStudents.length} Students`}
                    change={assignments.classSections.length ? `${assignments.classSections.length} class section(s)` : 'No allocation'}
                    isPositive={true}
                    context={primaryAssignment?.isClassTeacher ? 'Class-teacher roster' : 'Teaching allocation scope'}
                />
                <EnterpriseKpiCard
                    title="Today's Class Attendance"
                    value={attendanceValue}
                    change={attendanceChange}
                    isPositive={attendance.rate == null || attendance.rate >= 90}
                    context={`FN session · ${todayIso()}`}
                />
                <EnterpriseKpiCard
                    title='Star of the Month'
                    value={classSomWinner?.studentName || 'Not nominated'}
                    change={classSomWinner ? `Score ${classSomWinner.score ?? classSomWinner.gpa ?? '—'}` : 'Open recognition'}
                    isPositive={Boolean(classSomWinner)}
                    context={primaryLabel || 'Your class'}
                />
                <EnterpriseKpiCard
                    title='Marks Batches In Progress'
                    value={String(pendingMarks)}
                    change='Your mark-entry batches'
                    isPositive={pendingMarks === 0}
                    context='Draft / pending / submitted'
                />
            </div>

            <BiometricDashboardPanel
                audience='teacher'
                title='Class biometric punches'
                biometricPath='/teacher/attendance/biometric'
                allowedStudentKeys={biometricStudentKeys}
            />

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2 space-y-6'>
                    <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                        <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                            <div className='flex items-center gap-2'>
                                <Calendar size={16} className='text-blue-600' />
                                <h3 className='text-sm font-semibold text-slate-900'>Today&apos;s Teaching Schedule</h3>
                            </div>
                            <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600'>
                                {todayPeriods.length} Period{todayPeriods.length === 1 ? '' : 's'}
                            </span>
                        </div>

                        {todayPeriods.length === 0 ? (
                            <p className='text-xs text-slate-500'>
                                No periods found for {weekdayName()} on your class timetable.
                                {' '}
                                <NavLink to='/teacher/class/class-timetable' className='text-blue-600 font-semibold hover:underline'>
                                    Open class timetable
                                </NavLink>
                            </p>
                        ) : (
                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'>
                                {todayPeriods.map((period) => (
                                    <div
                                        key={`${period.label}-${period.subject}`}
                                        className='rounded-xl border border-slate-100 bg-slate-50/70 p-3'
                                    >
                                        <div className='flex items-center justify-between'>
                                            <span className='font-bold text-slate-800'>{period.label}</span>
                                        </div>
                                        <p className='font-semibold text-slate-800 mt-1'>{period.subject}</p>
                                        <p className='text-slate-500 text-[11px] mt-0.5'>{period.className}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3 mb-3'>
                            <div>
                                <h3 className='text-sm font-semibold text-slate-900'>
                                    {primaryLabel ? `${primaryLabel} Student Roster` : 'Assigned Student Roster'}
                                </h3>
                                <p className='text-xs text-slate-500 mt-0.5'>
                                    {studentsLoading
                                        ? 'Loading students…'
                                        : `Showing ${filteredStudents.length} of ${rosterStudents.length} students in scope.`}
                                </p>
                            </div>
                            <div className='relative w-full sm:w-64'>
                                <Search className='absolute left-3 top-2.5 text-slate-400' size={14} />
                                <input
                                    type='text'
                                    placeholder='Search by roll or name...'
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className='w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none'
                                />
                            </div>
                        </div>

                        <div className='overflow-x-auto'>
                            <table className='w-full text-left text-xs'>
                                <thead>
                                    <tr className='border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500'>
                                        <th className='py-2.5 px-3'>Roll / Adm</th>
                                        <th className='py-2.5 px-3'>Student Name</th>
                                        <th className='py-2.5 px-3'>Class</th>
                                        <th className='py-2.5 px-3'>Status</th>
                                        <th className='py-2.5 px-3 text-right'>Action</th>
                                    </tr>
                                </thead>
                                <tbody className='divide-y divide-slate-100 text-slate-700'>
                                    {!studentsLoading && filteredStudents.length === 0 ? (
                                        <tr>
                                            <td colSpan={5} className='py-8 text-center text-slate-400'>
                                                {assignments.emptyReason || 'No students in your allocated classes yet.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredStudents.slice(0, 10).map((stu) => (
                                            <tr key={stu.id} className='hover:bg-slate-50/70 transition'>
                                                <td className='py-2.5 px-3 font-mono font-semibold text-slate-800'>
                                                    {stu.rollNumber || stu.admissionNumber || '—'}
                                                </td>
                                                <td className='py-2.5 px-3'>
                                                    <div className='flex items-center gap-2'>
                                                        <div className='w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0'>
                                                            {initials(stu.name)}
                                                        </div>
                                                        <span className='font-medium text-slate-900'>{stu.name}</span>
                                                    </div>
                                                </td>
                                                <td className='py-2.5 px-3'>
                                                    {stu.classSection || classSectionLabel(stu) || '—'}
                                                </td>
                                                <td className='py-2.5 px-3'>
                                                    <span className='rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-100'>
                                                        {stu.placementStatus || stu.status || 'Active'}
                                                    </span>
                                                </td>
                                                <td className='py-2.5 px-3 text-right'>
                                                    <NavLink
                                                        to={`/teacher/user-management/students-list/view/${stu.id}`}
                                                        className='inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100'
                                                    >
                                                        View <ArrowRight size={10} />
                                                    </NavLink>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className='flex items-center justify-between border-t border-slate-100 pt-3 mt-3 text-xs text-slate-500'>
                            <span>
                                Showing {Math.min(10, filteredStudents.length)} of {rosterStudents.length} students
                            </span>
                            <NavLink
                                to='/teacher/user-management/students-list'
                                className='font-semibold text-blue-600 hover:underline'
                            >
                                Open full students list →
                            </NavLink>
                        </div>
                    </div>
                </div>

                <div className='space-y-6'>
                    <div className='rounded-[1.25rem] border border-amber-200/80 bg-gradient-to-b from-amber-50/60 to-white p-5 shadow-xs'>
                        <div className='flex items-center justify-between border-b border-amber-100 pb-3 mb-3'>
                            <div className='flex items-center gap-2'>
                                <Trophy size={16} className='text-amber-600' />
                                <h3 className='text-sm font-bold text-slate-900'>Star of the Month</h3>
                            </div>
                        </div>

                        {classSomWinner ? (
                            <div className='flex flex-col items-center text-center p-3'>
                                <div className='w-16 h-16 rounded-full bg-blue-600 text-white font-bold text-xl flex items-center justify-center shadow-md border-2 border-white ring-2 ring-amber-300'>
                                    {initials(classSomWinner.studentName)}
                                </div>
                                <h4 className='font-bold text-slate-900 text-sm mt-3'>{classSomWinner.studentName}</h4>
                                <p className='text-xs text-slate-500'>{classSomWinner.classKey || primaryLabel}</p>
                                {classSomWinner.citation ? (
                                    <div className='mt-3 rounded-xl bg-amber-50/70 border border-amber-100 p-2.5 text-left text-[11px] text-slate-700 italic'>
                                        &ldquo;{classSomWinner.citation}&rdquo;
                                    </div>
                                ) : null}
                            </div>
                        ) : (
                            <p className='text-xs text-slate-500'>
                                No Star of the Month record for this class yet. Nominate from recognition.
                            </p>
                        )}

                        <NavLink
                            to='/teacher/star-ratings/som-matrix'
                            className='mt-4 w-full inline-flex justify-center rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs py-2 text-center transition shadow-2xs'
                        >
                            Open Star Matrix
                        </NavLink>
                    </div>

                    <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                        <h3 className='text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3 mb-3'>
                            Quick Operations
                        </h3>
                        <div className='space-y-2.5 text-xs'>
                            <NavLink
                                to='/teacher/attendance/class-attendance'
                                className='flex items-center justify-between rounded-xl bg-slate-50 hover:bg-blue-50/60 p-3 transition border border-slate-100'
                            >
                                <div className='flex items-center gap-2.5'>
                                    <ClipboardCheck size={16} className='text-blue-600' />
                                    <div>
                                        <p className='font-semibold text-slate-800'>Class Daily Attendance</p>
                                        <p className='text-[11px] text-slate-400'>FN / AN live roster</p>
                                    </div>
                                </div>
                                <ArrowRight size={14} className='text-slate-400' />
                            </NavLink>

                            <NavLink
                                to='/teacher/student-deliverables/home-fun'
                                className='flex items-center justify-between rounded-xl bg-slate-50 hover:bg-blue-50/60 p-3 transition border border-slate-100'
                            >
                                <div className='flex items-center gap-2.5'>
                                    <BookOpen size={16} className='text-emerald-600' />
                                    <div>
                                        <p className='font-semibold text-slate-800'>Homework & Assignments</p>
                                        <p className='text-[11px] text-slate-400'>Home Fun deliverables</p>
                                    </div>
                                </div>
                                <ArrowRight size={14} className='text-slate-400' />
                            </NavLink>

                            <NavLink
                                to='/teacher/announcement'
                                className='flex items-center justify-between rounded-xl bg-slate-50 hover:bg-blue-50/60 p-3 transition border border-slate-100'
                            >
                                <div className='flex items-center gap-2.5'>
                                    <MessageSquare size={16} className='text-purple-600' />
                                    <div>
                                        <p className='font-semibold text-slate-800'>Announcements</p>
                                        <p className='text-[11px] text-slate-400'>Notify class / parents</p>
                                    </div>
                                </div>
                                <ArrowRight size={14} className='text-slate-400' />
                            </NavLink>

                            <NavLink
                                to='/teacher/student-evaluation/mark-entry'
                                className='flex items-center justify-between rounded-xl bg-slate-50 hover:bg-blue-50/60 p-3 transition border border-slate-100'
                            >
                                <div className='flex items-center gap-2.5'>
                                    <Users size={16} className='text-indigo-600' />
                                    <div>
                                        <p className='font-semibold text-slate-800'>Mark Entry</p>
                                        <p className='text-[11px] text-slate-400'>{pendingMarks} batch(es) in progress</p>
                                    </div>
                                </div>
                                <ArrowRight size={14} className='text-slate-400' />
                            </NavLink>
                        </div>
                    </div>

                    <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                        <div className='flex items-center gap-2 border-b border-slate-100 pb-3 mb-3'>
                            <AlertCircle size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Allocated Classes</h3>
                        </div>
                        {assignments.assignments.length === 0 ? (
                            <p className='text-xs text-slate-500'>{assignments.emptyReason || 'No allocations.'}</p>
                        ) : (
                            <ul className='space-y-2 text-xs'>
                                {assignments.assignments.slice(0, 8).map((row) => (
                                    <li
                                        key={`${row.className}-${row.section}-${row.subject}`}
                                        className='rounded-xl border border-slate-100 bg-slate-50/60 p-3'
                                    >
                                        <p className='font-semibold text-slate-800'>
                                            {classSectionLabel(row)}
                                            {row.isClassTeacher ? ' · Class Teacher' : ''}
                                        </p>
                                        <p className='text-slate-500 text-[11px] mt-0.5'>
                                            {row.subject || 'Subject mapping pending'}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>
            </div>

        </div>
    )
}

export default TeacherDashboard
