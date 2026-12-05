import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    Printer,
    FileText,
    GraduationCap,
    Bed,
    Clock,
    CheckCircle2,
    UserCheck,
    Bus,
} from 'lucide-react'
import mo_user from '../../../assets/images/no-profile.png'
import { getStudentFullProfileById, attendanceBadgeColor } from './studentFullProfileData'
import { ensureTeacherStudentDetail, hydrateTeacherStudentsList } from './studentsListData'
import { hostelService } from '../../../services/modules/hostelService'
import { academicService } from '../../../services/modules/academicService'
import { studentAttendanceCalendarApi } from '../../../services/attendanceApi'
import { canUseResultsApi, getStudentResultsApi } from '../../../services/resultsApi'

const Section = ({ title, icon: Icon, children }) => (
    <div className='bg-white rounded-2xl shadow-md p-6 border border-slate-100 print:shadow-none print:border-slate-300 print:p-4'>
        <div className='flex items-center gap-2 mb-6 border-b border-slate-100 pb-3 print:pb-2'>
            {Icon && <Icon className='text-[#515DEF] print:text-black shrink-0' size={20} />}
            <h2 className='text-lg font-bold text-slate-900'>{title}</h2>
        </div>
        {children}
    </div>
)

const Field = ({ label, value }) => (
    <div className='flex flex-col gap-y-1'>
        <span className='text-xs font-semibold text-slate-500 uppercase tracking-wider'>{label}</span>
        <span className='text-sm text-slate-800 font-medium whitespace-pre-wrap wrap-break-word'>{value || '—'}</span>
    </div>
)

const ViewStudentFullDetails = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [profile, setProfile] = useState(null)
    const [loadingProfile, setLoadingProfile] = useState(true)
    const [hostelEnrolment, setHostelEnrolment] = useState(null)
    const [academicDossier, setAcademicDossier] = useState(null)
    const [attendanceLogs, setAttendanceLogs] = useState([])
    const [attendanceSummary, setAttendanceSummary] = useState(null)
    const [scholasticResults, setScholasticResults] = useState([])

    useEffect(() => {
        if (!id) return undefined
        let cancelled = false
        setLoadingProfile(true)
        ;(async () => {
            try {
                await hydrateTeacherStudentsList()
                await ensureTeacherStudentDetail(id)
                if (!cancelled) setProfile(getStudentFullProfileById(id))
            } catch {
                if (!cancelled) setProfile(null)
            } finally {
                if (!cancelled) setLoadingProfile(false)
            }
        })()
        return () => {
            cancelled = true
        }
    }, [id])

    useEffect(() => {
        if (!id) return undefined
        let cancelled = false

        const fetchHostel = async () => {
            try {
                const res = await hostelService.getEnrolmentByStudentId(id)
                if (!cancelled && res?.success && res.data) {
                    setHostelEnrolment(res.data)
                }
            } catch {
                /* hostel optional */
            }
        }

        const fetchAcademic = async () => {
            try {
                const res = await academicService.getStudentDossier(id)
                if (!cancelled && res?.success && res.data) {
                    setAcademicDossier(res.data)
                } else if (!cancelled) {
                    setAcademicDossier(null)
                }
            } catch {
                if (!cancelled) setAcademicDossier(null)
            }
        }

        const fetchAttendance = async () => {
            const now = new Date()
            try {
                const calendar = await studentAttendanceCalendarApi(id, now.getFullYear(), now.getMonth() + 1)
                if (cancelled) return
                const entries = Object.entries(calendar || {})
                let present = 0
                let absent = 0
                let leave = 0
                const logs = entries
                    .map(([day, code]) => {
                        const statusCode = String(code || '').toUpperCase()
                        if (statusCode === 'P') present += 1
                        else if (statusCode === 'A') absent += 1
                        else if (statusCode === 'L') leave += 1
                        return {
                            date: `${String(day).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`,
                            status:
                                statusCode === 'P'
                                    ? 'Present'
                                    : statusCode === 'A'
                                      ? 'Absent'
                                      : statusCode === 'L'
                                        ? 'Leave'
                                        : statusCode === 'HD'
                                          ? 'Half Day'
                                          : statusCode || '—',
                            remarks: 'Class attendance register',
                        }
                    })
                    .filter((row) => row.status !== 'H' && row.status !== '—')
                    .sort((a, b) => b.date.localeCompare(a.date))
                const marked = present + absent + leave
                setAttendanceLogs(logs)
                setAttendanceSummary({
                    present,
                    absent,
                    leave,
                    marked,
                    percentage: marked ? Math.round((present / marked) * 1000) / 10 : null,
                })
            } catch {
                if (!cancelled) {
                    setAttendanceLogs([])
                    setAttendanceSummary(null)
                }
            }
        }

        const fetchResults = async () => {
            if (!canUseResultsApi()) {
                setScholasticResults([])
                return
            }
            try {
                const data = await getStudentResultsApi(id)
                if (cancelled) return
                const list = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.results)
                      ? data.results
                      : Array.isArray(data?.exams)
                        ? data.exams
                        : []
                setScholasticResults(
                    list.map((row) => ({
                        subject: row.subject || row.subjectName || '—',
                        code: row.subjectCode || row.code || '—',
                        theory: row.theory ?? '—',
                        practical: row.practical ?? row.ia ?? '—',
                        total: row.total ?? row.marks ?? '—',
                        max: row.maxMarks ?? row.max ?? '—',
                        grade: row.grade || '—',
                        points: row.gradePoint ?? row.points ?? '—',
                        faculty: row.faculty || row.teacherName || '—',
                        pass: row.pass !== false && String(row.result || '').toLowerCase() !== 'fail',
                    })),
                )
            } catch {
                if (!cancelled) setScholasticResults([])
            }
        }

        fetchHostel()
        fetchAcademic()
        fetchAttendance()
        fetchResults()
        return () => {
            cancelled = true
        }
    }, [id])

    if (loadingProfile) {
        return (
            <section className='space-y-6'>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-slate-500'>
                    Loading student dossier…
                </div>
            </section>
        )
    }

    const a = profile
    if (!a) {
        return (
            <section className='space-y-6'>
                <button
                    type='button'
                    onClick={() => navigate('/teacher/user-management/students-list')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Student record not found or could not be loaded.
                </div>
            </section>
        )
    }

    const addr = a.address || {}
    const contact = a.contact || {}
    const transport = a.transport || {}
    const parent = a.parent || {}

    const displayName = [a.firstName, a.middleName, a.lastName].filter(Boolean).join(' ')

    const numericTotals = scholasticResults.filter(
        (s) => Number.isFinite(Number(s.total)) && Number.isFinite(Number(s.max)),
    )
    const grandTotal = numericTotals.reduce((sum, s) => sum + Number(s.total), 0)
    const grandMax = numericTotals.reduce((sum, s) => sum + Number(s.max), 0)
    const overallPct = grandMax ? ((grandTotal / grandMax) * 100).toFixed(1) : null
    const gradePoints = scholasticResults.map((s) => Number(s.points)).filter((n) => Number.isFinite(n))
    const gpa = gradePoints.length
        ? (gradePoints.reduce((sum, n) => sum + n, 0) / gradePoints.length).toFixed(2)
        : null

    return (
        <section className='space-y-6 max-w-6xl mx-auto'>
            <div className='flex flex-wrap items-center justify-between gap-3 print:hidden'>
                <button
                    type='button'
                    onClick={() => navigate(`/teacher/user-management/students-list/view/${id}`)}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-lg px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer font-medium'
                >
                    <ArrowLeft size={18} />
                    Back to student profile
                </button>
                <div className='flex items-center gap-3'>
                    <button
                        type='button'
                        onClick={() => window.print()}
                        className='inline-flex items-center gap-2 text-sm bg-[#515DEF] text-white rounded-lg px-5 py-2.5 hover:bg-indigo-700 transition-colors font-semibold shadow-sm cursor-pointer'
                    >
                        <Printer size={18} />
                        Print Student Dossier / Export PDF
                    </button>
                </div>
            </div>

            <div className='hidden print:block border-b-2 border-slate-900 pb-4 mb-4 text-center'>
                <h1 className='text-xl font-bold uppercase tracking-wider text-slate-900'>
                    Queens Matriculation & Higher Secondary School
                </h1>
                <p className='text-xs text-slate-600 mt-0.5'>
                    Affiliated to CBSE, New Delhi • Institutional Code: QMIS-600028 • Academic Year 2025-2026
                </p>
                <p className='text-sm font-semibold uppercase tracking-wide text-indigo-900 mt-2 bg-slate-100 py-1 rounded'>
                    Comprehensive Student Academic & Administrative Dossier
                </p>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-6 border border-slate-100 print:shadow-none print:border-slate-300'>
                <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-6'>
                    <div className='flex items-center gap-5'>
                        <img
                            src={a.profileImage || mo_user}
                            alt=''
                            className='w-24 h-24 rounded-full object-cover ring-4 ring-indigo-50 print:ring-0 print:w-20 print:h-20'
                        />
                        <div>
                            <div className='flex items-center gap-2.5'>
                                <h1 className='text-2xl font-bold text-slate-900'>{displayName}</h1>
                                <span className='px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#515DEF] text-white print:bg-slate-200 print:text-black'>
                                    {a.class} - {a.classSection}
                                </span>
                            </div>
                            <p className='text-sm text-slate-600 mt-1.5'>
                                <span className='font-semibold text-slate-900'>Admission No:</span> {a.admissionNumber}
                                {' · '}
                                <span className='font-semibold text-slate-900'>Roll No:</span> {a.rollNumber || '—'}
                                {academicDossier?.scholasticRank ? (
                                    <>
                                        {' · '}
                                        <span className='font-semibold text-slate-900'>Academic Standing:</span> Rank{' '}
                                        {academicDossier.scholasticRank}
                                    </>
                                ) : null}
                            </p>
                            <div className='flex flex-wrap gap-2 mt-2.5'>
                                <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200'>
                                    <CheckCircle2 size={13} /> Status: {a.status}
                                </span>
                                {hostelEnrolment ? (
                                    <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200'>
                                        <Bed size={13} /> Hostel Resident ({hostelEnrolment.hostelBlockName || 'Block A'})
                                    </span>
                                ) : (
                                    <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200'>
                                        <Bus size={13} /> Day Scholar
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className='p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-1 text-right sm:min-w-[200px] print:bg-white print:border-slate-300'>
                        <span className='text-xs font-bold uppercase tracking-wider text-slate-500'>This month attendance</span>
                        <span className='text-2xl font-extrabold text-emerald-600'>
                            {attendanceSummary?.percentage != null ? `${attendanceSummary.percentage}%` : '—'}
                        </span>
                        <span className='text-xs text-slate-500'>
                            {attendanceSummary
                                ? `${attendanceSummary.present} / ${attendanceSummary.marked} days present`
                                : 'No marks yet'}
                        </span>
                    </div>
                </div>
            </div>

            <Section title='Attendance History & Verification' icon={Clock}>
                <div className='grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6'>
                    <div className='p-3.5 bg-slate-50 rounded-xl border border-slate-100 print:bg-white'>
                        <span className='text-xs font-semibold text-slate-500 uppercase block'>Marked days</span>
                        <span className='text-lg font-bold text-slate-900 mt-1 block'>
                            {attendanceSummary?.marked ?? '—'}
                        </span>
                    </div>
                    <div className='p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100 print:bg-white'>
                        <span className='text-xs font-semibold text-emerald-700 uppercase block'>Days Present</span>
                        <span className='text-lg font-bold text-emerald-800 mt-1 block'>
                            {attendanceSummary?.present ?? '—'}
                        </span>
                    </div>
                    <div className='p-3.5 bg-amber-50/60 rounded-xl border border-amber-100 print:bg-white'>
                        <span className='text-xs font-semibold text-amber-700 uppercase block'>Leaves</span>
                        <span className='text-lg font-bold text-amber-800 mt-1 block'>
                            {attendanceSummary?.leave ?? '—'}
                        </span>
                    </div>
                    <div className='p-3.5 bg-rose-50/60 rounded-xl border border-rose-100 print:bg-white'>
                        <span className='text-xs font-semibold text-rose-700 uppercase block'>Absences</span>
                        <span className='text-lg font-bold text-rose-800 mt-1 block'>
                            {attendanceSummary?.absent ?? '—'}
                        </span>
                    </div>
                </div>

                <h3 className='text-sm font-bold text-slate-800 uppercase tracking-wider mb-3'>Class register (this month)</h3>
                {attendanceLogs.length === 0 ? (
                    <p className='text-sm text-slate-500'>No attendance records for this month yet.</p>
                ) : (
                    <div className='overflow-x-auto border border-slate-200 rounded-xl print:border-slate-300'>
                        <table className='w-full text-left text-sm'>
                            <thead className='bg-slate-50 text-slate-700 font-semibold text-xs border-b border-slate-200'>
                                <tr>
                                    <th className='px-4 py-2.5'>Date</th>
                                    <th className='px-4 py-2.5'>Status</th>
                                    <th className='px-4 py-2.5'>Remarks</th>
                                </tr>
                            </thead>
                            <tbody className='divide-y divide-slate-100'>
                                {attendanceLogs.map((log, idx) => (
                                    <tr key={idx} className='hover:bg-slate-50/50'>
                                        <td className='px-4 py-2.5 font-medium text-slate-900'>{log.date}</td>
                                        <td className='px-4 py-2.5'>
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                                    attendanceBadgeColor[log.status] || 'bg-slate-100 text-slate-700'
                                                }`}
                                            >
                                                {log.status}
                                            </span>
                                        </td>
                                        <td className='px-4 py-2.5 text-slate-600 text-xs'>{log.remarks}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>

            <Section title='Academic Examination Marks & Results' icon={GraduationCap}>
                {scholasticResults.length === 0 ? (
                    <p className='text-sm text-slate-500'>No published exam results for this student yet.</p>
                ) : (
                    <>
                        <div className='flex flex-wrap items-center justify-between gap-4 p-4 mb-5 rounded-xl bg-indigo-50/60 border border-indigo-100 print:bg-white print:border-slate-300'>
                            <div>
                                <span className='text-xs font-bold text-indigo-900 uppercase block'>Published results</span>
                                <span className='text-sm font-medium text-indigo-800'>From mark entry / report card</span>
                            </div>
                            <div className='flex items-center gap-4 text-right'>
                                <div>
                                    <span className='text-xs text-slate-500 block uppercase'>Grand Total</span>
                                    <span className='text-lg font-bold text-slate-900'>
                                        {grandMax
                                            ? `${grandTotal} / ${grandMax}${overallPct ? ` (${overallPct}%)` : ''}`
                                            : '—'}
                                    </span>
                                </div>
                                <div className='pl-4 border-l border-indigo-200'>
                                    <span className='text-xs text-slate-500 block uppercase'>GPA</span>
                                    <span className='text-lg font-bold text-emerald-700'>{gpa || '—'}</span>
                                </div>
                            </div>
                        </div>

                        <div className='overflow-x-auto border border-slate-200 rounded-xl print:border-slate-300 mb-4'>
                            <table className='w-full text-left text-sm'>
                                <thead className='bg-slate-50 text-slate-700 font-semibold text-xs border-b border-slate-200'>
                                    <tr>
                                        <th className='px-4 py-2.5'>Subject Name</th>
                                        <th className='px-4 py-2.5'>Code</th>
                                        <th className='px-4 py-2.5 text-center'>Theory</th>
                                        <th className='px-4 py-2.5 text-center'>IA/Practical</th>
                                        <th className='px-4 py-2.5 text-center'>Total Marks</th>
                                        <th className='px-4 py-2.5 text-center'>Grade</th>
                                        <th className='px-4 py-2.5 text-center'>Grade Point</th>
                                        <th className='px-4 py-2.5'>Faculty</th>
                                        <th className='px-4 py-2.5 text-center'>Result</th>
                                    </tr>
                                </thead>
                                <tbody className='divide-y divide-slate-100'>
                                    {scholasticResults.map((sub, idx) => (
                                        <tr key={idx} className='hover:bg-slate-50/50'>
                                            <td className='px-4 py-2.5 font-medium text-slate-900'>{sub.subject}</td>
                                            <td className='px-4 py-2.5 font-mono text-xs text-slate-500'>{sub.code}</td>
                                            <td className='px-4 py-2.5 text-center text-slate-700'>{sub.theory}</td>
                                            <td className='px-4 py-2.5 text-center text-slate-700'>{sub.practical}</td>
                                            <td className='px-4 py-2.5 text-center font-bold text-slate-900'>
                                                {sub.total}
                                                {sub.max !== '—' ? ` / ${sub.max}` : ''}
                                            </td>
                                            <td className='px-4 py-2.5 text-center'>
                                                <span className='px-2 py-0.5 rounded text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200'>
                                                    {sub.grade}
                                                </span>
                                            </td>
                                            <td className='px-4 py-2.5 text-center font-bold text-slate-800'>{sub.points}</td>
                                            <td className='px-4 py-2.5 text-slate-600 text-xs'>{sub.faculty}</td>
                                            <td className='px-4 py-2.5 text-center'>
                                                <span
                                                    className={`px-2 py-0.5 rounded text-xs font-bold ${
                                                        sub.pass
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-rose-50 text-rose-700'
                                                    }`}
                                                >
                                                    {sub.pass ? 'Pass' : 'Fail'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </Section>

            <Section title='Boarding & Residential Accommodation Status' icon={Bed}>
                {hostelEnrolment ? (
                    <div className='space-y-4'>
                        <div className='p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between'>
                            <div>
                                <span className='text-xs font-bold text-indigo-900 uppercase block'>Residential Classification</span>
                                <span className='text-base font-bold text-indigo-800'>Resident Scholar / Full Boarder</span>
                            </div>
                            <span className='px-3 py-1 rounded-full text-xs font-bold bg-indigo-600 text-white'>
                                Active Enrolment
                            </span>
                        </div>
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'>
                            <Field label='Hostel Block' value={hostelEnrolment.hostelBlockName || '—'} />
                            <Field
                                label='Room Allocation'
                                value={hostelEnrolment.roomNumber ? `Room ${hostelEnrolment.roomNumber}` : '—'}
                            />
                            <Field
                                label='Bed Assigned'
                                value={hostelEnrolment.bedNumber ? `Bed ${hostelEnrolment.bedNumber}` : '—'}
                            />
                            <Field label='Check-in Date' value={hostelEnrolment.checkInDate || '—'} />
                            <Field
                                label='Annual Hostel Fee'
                                value={
                                    hostelEnrolment.annualHostelFee != null
                                        ? `₹${Number(hostelEnrolment.annualHostelFee).toLocaleString('en-IN')}`
                                        : '—'
                                }
                            />
                        </div>
                    </div>
                ) : (
                    <div className='p-5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between print:bg-white'>
                        <div>
                            <span className='text-xs font-bold text-slate-500 uppercase block'>Residential Classification</span>
                            <span className='text-base font-bold text-slate-800'>Day Scholar (Non-Boarding Student)</span>
                            <p className='text-xs text-slate-500 mt-1'>
                                {transport.routeList && transport.routeList !== '—'
                                    ? `Transport route ${transport.routeList}${
                                          transport.busStop && transport.busStop !== '—'
                                              ? ` · stop ${transport.busStop}`
                                              : ''
                                      }.`
                                    : 'No transport route recorded on admission.'}
                            </p>
                        </div>
                        <span className='px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700'>
                            Day Commuter
                        </span>
                    </div>
                )}
            </Section>

            <Section title='Admission & Institutional Enrollment' icon={FileText}>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='Admission date' value={a.admissionDate} />
                    <Field label='Class' value={a.class} />
                    <Field label='Class section' value={a.classSection} />
                    <Field label='Registration fees' value={a.registrationFees} />
                    <Field label='Batch year' value={a.batchYear} />
                    <Field label='Batch end year' value={a.batchEndYear} />
                    <Field label='Fees timeline' value={a.feesTimeline} />
                    <Field label='Status' value={a.status} />
                    <Field label='Student ID' value={a.studentId} />
                </div>
            </Section>

            <Section title='Student Demographic & Medical Profile' icon={UserCheck}>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='First name' value={a.firstName} />
                    <Field label='Middle name' value={a.middleName} />
                    <Field label='Last name' value={a.lastName} />
                    <Field label='Gender' value={a.gender} />
                    <Field label='Religion' value={a.religion} />
                    <Field label='Caste' value={a.caste} />
                    <Field label='Date of birth' value={a.dateOfBirth} />
                    <Field label='Blood group' value={a.bloodGroup} />
                    <Field label='Height' value={a.height} />
                    <Field label='Weight' value={a.weight} />
                    <div className='lg:col-span-3'>
                        <Field label='Medical history' value={a.medicalHistory} />
                    </div>
                    <div className='lg:col-span-3'>
                        <Field label='Previous school' value={a.previousSchool} />
                    </div>
                </div>
            </Section>

            <Section title='Transport & Commute Allocation' icon={Bus}>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='Assigned Route' value={transport.routeList} />
                    <Field label='Designated Bus Stop' value={transport.busStop} />
                </div>
            </Section>

            <Section title='Parent & Guardian Context' icon={UserCheck}>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='Father name' value={parent.fatherName} />
                    <Field label='Mother name' value={parent.motherName} />
                    <Field label='Father occupation' value={parent.fatherOccupation} />
                    <Field label='Mother occupation' value={parent.motherOccupation} />
                    <Field label='Father yearly income' value={parent.fatherYearlyIncome} />
                    <Field label='Mother yearly income' value={parent.motherYearlyIncome} />
                    <Field label='Siblings' value={parent.siblings} />
                </div>
            </Section>

            <Section title='Residential & Contact Coordinates' icon={FileText}>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <div className='lg:col-span-3'>
                        <Field label='Student Residential Address' value={addr.address} />
                    </div>
                    <Field label='Country' value={addr.country} />
                    <Field label='State' value={addr.state} />
                    <Field label='City' value={addr.city} />
                    <Field label='Mobile number' value={contact.mobileNumber} />
                    <Field label='Alternative number' value={contact.alternativeNumber} />
                    <Field label='Email' value={contact.email} />
                </div>
            </Section>

            <div className='hidden print:grid grid-cols-3 gap-8 mt-12 pt-8 border-t-2 border-slate-400 text-center text-xs'>
                <div>
                    <div className='h-12'></div>
                    <div className='border-t border-slate-900 pt-1 font-bold'>Class Teacher Signature</div>
                    <div className='text-slate-500'>Verified & Recorded</div>
                </div>
                <div>
                    <div className='h-12'></div>
                    <div className='border-t border-slate-900 pt-1 font-bold'>Academic Coordinator</div>
                    <div className='text-slate-500'>Dean of Academics</div>
                </div>
                <div>
                    <div className='h-12'></div>
                    <div className='border-t border-slate-900 pt-1 font-bold'>Principal / Head of Institution</div>
                    <div className='text-slate-500'>Seal & Affiliation Stamp</div>
                </div>
            </div>
        </section>
    )
}

export default ViewStudentFullDetails
