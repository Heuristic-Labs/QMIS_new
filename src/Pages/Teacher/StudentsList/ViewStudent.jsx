import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, NavLink } from 'react-router-dom'
import {
    ArrowLeft,
    ChevronRight,
    Users,
    CreditCard,
    BookOpen,
    Phone,
    Mail,
    Award,
    Printer
} from 'lucide-react'
import { ensureTeacherStudentDetail, hydrateTeacherStudentsList } from './studentsListData'
import StudentAttendanceDetails from './Components/StudentAttendanceDetails'
import StudentResultDetails from './Components/StudentResultDetails'

const Field = ({ label, value }) => (
    <div className='flex flex-col gap-y-1'>
        <span className='text-xs font-semibold text-slate-500 uppercase tracking-wider'>{label}</span>
        <span className='text-sm text-slate-800 font-medium whitespace-pre-wrap wrap-break-word'>
            {value || '—'}
        </span>
    </div>
)

const ViewStudent = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [student, setStudent] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false
        setLoading(true)
        setError('')
        ;(async () => {
            try {
                await hydrateTeacherStudentsList()
                const detail = await ensureTeacherStudentDetail(id)
                if (!cancelled) setStudent(detail)
            } catch (err) {
                if (!cancelled) {
                    setStudent(null)
                    setError(err?.message || 'Student could not be loaded.')
                }
            } finally {
                if (!cancelled) setLoading(false)
            }
        })()
        return () => {
            cancelled = true
        }
    }, [id])

    return (
        <section className='space-y-6'>
            <div className='flex flex-wrap items-center justify-between gap-3 print:hidden'>
                <button
                    type='button'
                    onClick={() => navigate('/teacher/user-management/students-list')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-lg px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer font-medium'
                >
                    <ArrowLeft size={18} />
                    Back to Students List
                </button>
                <div className='flex items-center gap-3'>
                    <button
                        type='button'
                        onClick={() => window.print()}
                        className='inline-flex items-center gap-2 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg px-4 py-2 font-medium cursor-pointer transition-colors'
                    >
                        <Printer size={16} />
                        Print Profile
                    </button>
                    <NavLink
                        to={`/teacher/user-management/students-list/view/${id}/full`}
                        className='inline-flex items-center gap-2 text-sm bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg px-4 py-2 hover:bg-indigo-100 transition-colors font-semibold cursor-pointer'
                    >
                        Detailed Administrative Dossier
                        <ChevronRight size={16} />
                    </NavLink>
                </div>
            </div>

            {loading ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-slate-500'>
                    Loading student profile…
                </div>
            ) : !student ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-slate-500'>
                    {error || 'Student record not found or could not be loaded.'}
                </div>
            ) : (
                <>
                    {/* Header Card */}
                    <div className='bg-white rounded-2xl shadow-md p-6'>
                        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
                            <div className='flex items-center gap-4'>
                                <img
                                    src={student.profile}
                                    alt={student.name}
                                    className='w-18 h-18 rounded-full object-cover ring-4 ring-indigo-50'
                                />
                                <div>
                                    <div className='flex items-center gap-2'>
                                        <h1 className='text-2xl font-bold text-slate-900'>{student.name}</h1>
                                        <span className='px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#515DEF] text-white'>
                                            Roll: {student.rollNumber}
                                        </span>
                                    </div>
                                    <p className='text-sm text-slate-500 mt-1'>
                                        Admission No: <strong>{student.admissionNumber}</strong> • Class: <strong>{student.classSection || `${student.className}${student.section ? ` - ${student.section}` : ''}`}</strong>
                                    </p>
                                </div>
                            </div>

                            {/* Fee Badge */}
                            <div className='p-3 rounded-xl border flex items-center gap-3 self-start sm:self-auto bg-slate-50 border-slate-200'>
                                <CreditCard
                                    className={
                                        student.feeStatus === 'Paid' || student.feeStatus === 'Cleared'
                                            ? 'text-emerald-600'
                                            : student.feeStatus === 'Pending' || student.feeStatus === 'Partial'
                                              ? 'text-amber-600'
                                              : 'text-slate-400'
                                    }
                                    size={24}
                                />
                                <div>
                                    <span className='text-xs text-slate-500 block uppercase font-semibold'>
                                        Academic year fee status
                                    </span>
                                    <span
                                        className={`text-sm font-bold ${
                                            student.feeStatus === 'Paid' || student.feeStatus === 'Cleared'
                                                ? 'text-emerald-700'
                                                : student.feeStatus === 'Pending' || student.feeStatus === 'Partial'
                                                  ? 'text-amber-700'
                                                  : 'text-slate-600'
                                        }`}
                                    >
                                        {student.feeStatus === 'Paid'
                                            ? 'Paid in Full'
                                            : student.feeStatus === 'Cleared'
                                              ? 'Cleared'
                                              : student.feeStatus === 'Partial'
                                                ? `Partial · due ${student.pendingFeeAmount || '—'}`
                                                : student.feeStatus === 'Pending'
                                                  ? `Pending (${student.pendingFeeAmount || '—'})`
                                                  : '—'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Personal Information */}
                        <div className='mt-6 pt-6 border-t border-slate-100'>
                            <h2 className='text-base font-bold text-slate-900 mb-4'>Personal Information</h2>
                            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'>
                                <Field label='Full Name' value={student.name} />
                                <Field label='Gender' value={student.gender} />
                                <Field label='Date Of Birth' value={student.dateOfBirth} />
                                <Field label='Student Email' value={student.email} />
                                <Field label='Mobile Number' value={student.mobileNumber} />
                                <Field label='City & State' value={`${student.city || ''}, ${student.state || ''}`} />
                                <Field label='Country' value={student.country || 'India'} />
                                <Field label='Class & Section' value={`${student.className} - ${student.section}`} />
                            </div>
                        </div>
                    </div>

                    {/* Consolidated Parent & Guardian Information */}
                    <div className='bg-white rounded-2xl shadow-md p-6'>
                        <div className='flex items-center gap-2 mb-4'>
                            <Users className='text-[#515DEF]' size={20} />
                            <h2 className='text-lg font-bold text-slate-900'>Parent & Guardian Information</h2>
                        </div>
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-50 p-5 rounded-xl border border-slate-100'>
                            <div className='space-y-1'>
                                <span className='text-xs font-semibold text-slate-500 uppercase'>Father / Primary Guardian</span>
                                <p className='text-sm font-bold text-slate-900'>{student.parentName || '—'}</p>
                                <p className='text-xs text-slate-500'>Occupation: {student.parentOccupation || '—'}</p>
                            </div>
                            <div className='space-y-1'>
                                <span className='text-xs font-semibold text-slate-500 uppercase'>Mother Name</span>
                                <p className='text-sm font-bold text-slate-900'>{student.motherName || '—'}</p>
                            </div>
                            <div className='space-y-1'>
                                <span className='text-xs font-semibold text-slate-500 uppercase'>Primary Contact Phone</span>
                                <div className='flex items-center gap-1.5 text-sm font-bold text-slate-900'>
                                    <Phone size={14} className='text-slate-400' />
                                    {student.parentContact && student.parentContact !== '—'
                                        ? student.parentContact
                                        : student.mobileNumber || '—'}
                                </div>
                            </div>
                            <div className='space-y-1'>
                                <span className='text-xs font-semibold text-slate-500 uppercase'>Parent Email</span>
                                <div className='flex items-center gap-1.5 text-sm font-medium text-slate-800'>
                                    <Mail size={14} className='text-slate-400' />
                                    {student.parentEmail || '—'}
                                </div>
                            </div>
                            <div className='space-y-1'>
                                <span className='text-xs font-semibold text-slate-500 uppercase'>Residential Address</span>
                                <p className='text-sm text-slate-800'>
                                    {[student.city, student.state, student.country].filter(Boolean).join(', ') || '—'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Fee Payment History & Status */}
                    <div className='bg-white rounded-2xl shadow-md p-6'>
                        <div className='flex items-center justify-between mb-4'>
                            <div className='flex items-center gap-2'>
                                <CreditCard className='text-[#515DEF]' size={20} />
                                <h2 className='text-lg font-bold text-slate-900'>Fee Status & Payment History</h2>
                            </div>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                student.feeStatus === 'Paid' || student.feeStatus === 'Cleared'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : student.feeStatus === 'Pending'
                                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                      : 'bg-slate-50 text-slate-600 border border-slate-200'
                            }`}>
                                {student.feeStatus && student.feeStatus !== '—' ? student.feeStatus : 'Not available'}
                            </span>
                        </div>
                        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4'>
                            <div className='p-4 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Registration / recorded fees</span>
                                <span className='text-lg font-bold text-slate-900'>{student.totalFees || '—'}</span>
                            </div>
                            <div className='p-4 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Fee group</span>
                                <span className='text-sm font-semibold text-slate-700 block mt-1'>
                                    {student.admissionSnapshot?.feesGroup || student.term1Status || '—'}
                                </span>
                            </div>
                            <div className='p-4 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Pending amount</span>
                                <span className='text-sm font-semibold block mt-1 text-slate-700'>
                                    {student.pendingFeeAmount || '—'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Student History & Conduct Card */}
                    <div className='bg-white rounded-2xl shadow-md p-6'>
                        <div className='flex items-center gap-2 mb-4'>
                            <BookOpen className='text-[#515DEF]' size={20} />
                            <h2 className='text-lg font-bold text-slate-900'>Student History & Academic Profile</h2>
                        </div>
                        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
                            <div className='p-3.5 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Admission Date</span>
                                <span className='text-sm font-bold text-slate-800'>{student.studentHistory?.admissionDate || '—'}</span>
                            </div>
                            <div className='p-3.5 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Previous School</span>
                                <span className='text-sm font-bold text-slate-800'>{student.studentHistory?.previousSchool || '—'}</span>
                            </div>
                            <div className='p-3.5 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Placement / status</span>
                                <span className='text-sm font-bold text-indigo-700'>{student.studentHistory?.academicStanding || student.placementStatus || '—'}</span>
                            </div>
                            <div className='p-3.5 rounded-xl bg-slate-50 border border-slate-100'>
                                <span className='text-xs text-slate-500 block uppercase font-semibold'>Overall Attendance Rate</span>
                                <span className='text-sm font-bold text-emerald-700'>{student.studentHistory?.attendanceRate || '—'}</span>
                            </div>
                        </div>
                        {student.studentHistory?.achievements && (
                            <div className='mt-4 p-3.5 bg-amber-50/60 border border-amber-200/60 rounded-xl flex items-start gap-2.5'>
                                <Award className='text-amber-600 shrink-0 mt-0.5' size={18} />
                                <div>
                                    <span className='text-xs font-bold text-amber-900 uppercase'>Co-Curricular & Special Achievements</span>
                                    <p className='text-xs text-amber-800 mt-0.5'>{student.studentHistory.achievements}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Attendance Information */}
                    <div>
                        <h2 className='text-xl font-semibold text-black mb-4'>Recent Attendance History</h2>
                        <StudentAttendanceDetails studentId={student.id || id} studentName={student.name} />
                    </div>

                    {/* Results */}
                    <div>
                        <h2 className='text-xl font-semibold text-black mb-4'>Academic Results & Assessments</h2>
                        <StudentResultDetails studentId={student.id || id} studentName={student.name} />
                    </div>
                </>
            )}
        </section>
    )
}

export default ViewStudent
