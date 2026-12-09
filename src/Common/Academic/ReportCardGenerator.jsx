import React, { useState, useRef, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import {
    Printer,
    Download,
    Award,
    Calendar,
    User,
    CheckCircle2,
    BookOpen,
    Sparkles,
    ChevronLeft,
    ChevronRight,
    FileText,
    Filter,
    RefreshCw,
    GraduationCap,
    Check,
} from 'lucide-react'
import { useActiveStudent } from '../../context/ActiveStudentContext'
import {
    getApprovedMarksForStudent,
    getGradeFromPercentage,
    CLASSES,
    SECTIONS,
} from '../MarkEntryApproval/markEntryApprovalData'
import { getStudentsList } from '../../Pages/Teacher/StudentsList/studentsListData'

export const SAMPLE_STUDENTS = []

const EMPTY_BFIT = { name: '—', marks: '—', maxMarks: '—', points: '—', credits: '—', faculty: '—' }
const EMPTY_CCA = { name: '—', marks: '—', maxMarks: '—', points: '—', credits: '—', faculty: '—' }

const ReportCardGenerator = () => {
    const location = useLocation()
    const { activeStudent, isParentPortal } = useActiveStudent()

    const isStudentPortal = location.pathname.startsWith('/student')
    const isParentRole = location.pathname.startsWith('/parent') || isParentPortal
    const isRestrictedToSingleStudent = isStudentPortal || isParentRole

    // Enrolled students only — never SAMPLE_STUDENTS demo roster.
    const systemStudents = useMemo(() => {
        const roster = getStudentsList() || []
        return roster.map((s) => ({
            id: s.id,
            rollNo: s.rollNumber || s.admissionNumber || `QMIS-${s.id}`,
            name: s.name,
            gradeSec: `Grade ${s.className?.replace('Class ', '') || ''} - Section ${s.section || ''}`.replace(/\s+-\s+Section\s*$/, ''),
            className: String(s.className?.replace('Class ', '') || ''),
            section: s.section || '',
            attendance: s.studentHistory?.attendanceRate ? String(s.studentHistory.attendanceRate) : '—',
            attendancePercent: s.studentHistory?.attendanceRate || '—',
            classMentor: '—',
            principalName: '—',
            studentRaw: s,
        }))
    }, [])

    // Filter states for staff
    const [selectedClass, setSelectedClass] = useState('')
    const [selectedSection, setSelectedSection] = useState('')
    const [selectedStudentId, setSelectedStudentId] = useState(() => {
        if (isRestrictedToSingleStudent && activeStudent?.id) {
            return activeStudent.id
        }
        return ''
    })
    const [selectedTerm, setSelectedTerm] = useState('TERM 2')
    const [generatedNotice, setGeneratedNotice] = useState('')

    const reportCardRef = useRef(null)

    // Current active student profile — roster / portal only; blank when none.
    const activeStudentProfile = useMemo(() => {
        if (isRestrictedToSingleStudent && activeStudent?.id) {
            const match = systemStudents.find(
                (s) => s.id === activeStudent.id || (activeStudent.name && s.name.toLowerCase() === activeStudent.name.toLowerCase())
            )
            if (match) return match
            return {
                id: activeStudent.id || '',
                rollNo: activeStudent.rollNumber || '—',
                name: activeStudent.name || '—',
                gradeSec: activeStudent.className
                    ? `Grade ${activeStudent.className}${activeStudent.section ? ` - Section ${activeStudent.section}` : ''}`
                    : '—',
                className: activeStudent.className || '',
                section: activeStudent.section || '',
                attendance: '—',
                attendancePercent: '—',
                classMentor: '—',
                principalName: '—',
            }
        }

        const match = systemStudents.find((s) => s.id === selectedStudentId)
        if (match) return match
        return systemStudents[0] || null
    }, [isRestrictedToSingleStudent, activeStudent, selectedStudentId, systemStudents])

    // Load approved marks for this student if available
    const approvedMarks = useMemo(() => {
        if (!activeStudentProfile?.id) return []
        return getApprovedMarksForStudent(activeStudentProfile.id) || []
    }, [activeStudentProfile?.id])

    // Build scholastic subjects dynamically — approved marks only; never invent DEFAULT subjects.
    const computedScholastics = useMemo(() => {
        if (approvedMarks && approvedMarks.length > 0) {
            return approvedMarks.map((m) => {
                const obtained = Number(m.obtainedMarks) || 0
                const max = Number(m.totalMarks) || 100
                const pct = Math.round((obtained / max) * 100)
                const pts = Math.round((obtained / max) * 40)
                const creds = pct >= 33 ? 40 : 0
                return {
                    subject: m.subject,
                    marks: obtained,
                    maxMarks: max,
                    points: pts,
                    credits: creds,
                    teacher: m.faculty || 'Subject Faculty',
                }
            })
        }
        return []
    }, [approvedMarks])

    const bfitData = useMemo(() => EMPTY_BFIT, [])
    const ccaData = useMemo(() => EMPTY_CCA, [])

    // Compute totals dynamically from scholastic subjects and co-curricular assessments
    const totalMarks = useMemo(
        () => computedScholastics.reduce((sum, s) => sum + (Number(s.marks) || 0), 0),
        [computedScholastics]
    )
    const maxTotalMarks = useMemo(
        () => computedScholastics.reduce((sum, s) => sum + (Number(s.maxMarks) || 0), 0),
        [computedScholastics]
    )
    const totalEarnedPoints = useMemo(
        () => computedScholastics.reduce((sum, s) => sum + (Number(s.points) || 0), 0),
        [computedScholastics]
    )
    const overallPercentage = useMemo(
        () => (maxTotalMarks > 0 ? Math.round((totalMarks / maxTotalMarks) * 100) : 0),
        [totalMarks, maxTotalMarks]
    )
    const overallGrade = useMemo(
        () => getGradeFromPercentage(overallPercentage),
        [overallPercentage]
    )

    // Handle Print
    const handlePrint = () => {
        window.print()
    }

    // Handle Generate / Refresh
    const handleGenerate = () => {
        if (!activeStudentProfile?.name) {
            setGeneratedNotice('No roster student selected. Report card stays blank until enrolled students and approved marks exist.')
            setTimeout(() => setGeneratedNotice(''), 4000)
            return
        }
        setGeneratedNotice(`Report Card generated & updated for ${activeStudentProfile.name} (${selectedTerm}).`)
        setTimeout(() => setGeneratedNotice(''), 4000)
    }

    // Available students filtered by selected class and section
    const classFilteredStudents = useMemo(() => {
        const filtered = systemStudents.filter(
            (s) => s.className === selectedClass && s.section === selectedSection
        )
        return filtered.length > 0 ? filtered : systemStudents
    }, [systemStudents, selectedClass, selectedSection])

    return (
        <section className="space-y-6">
            {/* Screen Action & Filter Bar */}
            <div className="print:hidden bg-white rounded-2xl p-5 shadow-sm border border-slate-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-1">
                            <Sparkles size={14} />
                            <span>Official CBSE Assessment Matrix</span>
                        </div>
                        <h2 className="text-xl font-bold text-slate-900">
                            Student Progress Report Card
                        </h2>
                        <p className="text-xs text-slate-500">
                            Official Queen Mira International School Grade &amp; Credit Conversion Framework (2025 - 2026).
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleGenerate}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        >
                            <RefreshCw size={14} />
                            <span>Regenerate Card</span>
                        </button>
                        <button
                            type="button"
                            onClick={handlePrint}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                        >
                            <Printer size={15} />
                            <span>Print / Download PDF</span>
                        </button>
                    </div>
                </div>

                {generatedNotice && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-150">
                        <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                        <span>{generatedNotice}</span>
                    </div>
                )}

                {/* Filter Controls for Staff vs Student/Parent */}
                {!isRestrictedToSingleStudent ? (
                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Grade / Class:
                            </label>
                            <select
                                value={selectedClass}
                                onChange={(e) => setSelectedClass(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                            >
                                {CLASSES.map((c) => (
                                    <option key={c} value={c}>
                                        Grade {c}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Section:
                            </label>
                            <select
                                value={selectedSection}
                                onChange={(e) => setSelectedSection(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                            >
                                {SECTIONS.map((sec) => (
                                    <option key={sec} value={sec}>
                                        Section {sec}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Student:
                            </label>
                            <select
                                value={selectedStudentId}
                                onChange={(e) => setSelectedStudentId(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                            >
                                {classFilteredStudents.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name} ({s.rollNo})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                                Evaluation Term:
                            </label>
                            <select
                                value={selectedTerm}
                                onChange={(e) => setSelectedTerm(e.target.value)}
                                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                            >
                                <option value="TERM 1">TERM 1</option>
                                <option value="TERM 2">TERM 2</option>
                                <option value="ANNUAL">ANNUAL CONSOLIDATED</option>
                                <option value="MID TERM">MID TERM ASSESSMENT</option>
                            </select>
                        </div>
                    </div>
                ) : (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">Active Student:</span>
                            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold">
                                {activeStudentProfile?.name || '—'} • {activeStudentProfile?.rollNo || '—'} ({activeStudentProfile?.gradeSec || '—'})
                            </span>
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="font-bold text-slate-700">Term:</label>
                            <select
                                value={selectedTerm}
                                onChange={(e) => setSelectedTerm(e.target.value)}
                                className="px-3 py-1.5 text-xs font-bold bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="TERM 1">TERM 1</option>
                                <option value="TERM 2">TERM 2</option>
                                <option value="ANNUAL">ANNUAL CONSOLIDATED</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>

            {!activeStudentProfile ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
                    No roster student available. Report cards stay blank until enrolled students and approved marks exist in the database.
                </div>
            ) : null}

            {/* OFFICIAL CBSE / QMIS REPORT CARD DISPLAY */}

            {activeStudentProfile ? (
            <div
                ref={reportCardRef}
                className="bg-white rounded-2xl shadow-lg border border-slate-300 p-8 max-w-4xl mx-auto text-slate-900 font-sans print:shadow-none print:border-none print:p-0 print:m-0"
            >
                {/* Header Banner */}
                <div className="text-center border-b-2 border-slate-900 pb-5 mb-6">
                    <div className="flex items-center justify-center gap-3 mb-2">
                        <div className="w-12 h-12 rounded-xl bg-blue-900 text-white flex items-center justify-center font-black text-xl tracking-wider">
                            QMIS
                        </div>
                        <div>
                            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-slate-900">
                                QUEEN MIRA INTERNATIONAL SCHOOL
                            </h1>
                            <p className="text-[11px] font-bold text-slate-600 tracking-wider uppercase">
                                Affiliated to CBSE • Kochadai, Madurai • Academic Year 2025 - 2026
                            </p>
                        </div>
                    </div>
                    <div className="inline-block bg-slate-900 text-white text-xs font-bold tracking-widest px-6 py-1 rounded-full uppercase mt-1">
                        OFFICIAL ACADEMIC AND ASSESSMENT POLICY PROGRESS REPORT ({selectedTerm})
                    </div>
                </div>

                {/* Student Info Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-6 font-semibold">
                    <div>
                        <span className="block text-[10px] text-slate-500 uppercase">Student Roll No</span>
                        <span className="font-mono text-slate-900 text-sm font-bold">{activeStudentProfile.rollNo}</span>
                    </div>
                    <div>
                        <span className="block text-[10px] text-slate-500 uppercase">Student Name</span>
                        <span className="text-slate-900 text-sm font-bold">{activeStudentProfile.name}</span>
                    </div>
                    <div>
                        <span className="block text-[10px] text-slate-500 uppercase">Grade &amp; Section</span>
                        <span className="text-slate-900 text-sm font-bold">{activeStudentProfile.gradeSec}</span>
                    </div>
                    <div>
                        <span className="block text-[10px] text-slate-500 uppercase">Term Attendance</span>
                        <span className="text-emerald-700 text-sm font-bold">
                            {activeStudentProfile.attendance} ({activeStudentProfile.attendancePercent})
                        </span>
                    </div>
                </div>

                {/* Section 1: Scholastics */}
                <div className="mb-6">
                    <div className="flex items-center justify-between border-b-2 border-blue-900 pb-1.5 mb-3">
                        <h3 className="text-sm font-black text-blue-950 uppercase tracking-wide flex items-center gap-2">
                            <BookOpen size={16} className="text-blue-700" />
                            1. Scholastics — Academics &amp; Core Disciplines ({selectedTerm})
                        </h3>
                        <span className="text-[11px] font-bold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded">
                            Marks &amp; Credit System • Overall Grade: {overallGrade} ({overallPercentage}%)
                        </span>
                    </div>

                    <div className="overflow-x-auto border border-slate-300 rounded-lg">
                        <table className="w-full text-xs text-left divide-y divide-slate-200">
                            <thead className="bg-slate-100 font-bold text-slate-800 uppercase text-[10px]">
                                <tr>
                                    <th className="py-2.5 px-3">Particulars / Subject</th>
                                    <th className="py-2.5 px-3 text-center">Marks Earned</th>
                                    <th className="py-2.5 px-3 text-center">Max Marks</th>
                                    <th className="py-2.5 px-3 text-center">Grade</th>
                                    <th className="py-2.5 px-3 text-center">Earned Points</th>
                                    <th className="py-2.5 px-3 text-center">Credits</th>
                                    <th className="py-2.5 px-3">Subject Faculty</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-medium">
                                {computedScholastics.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-4 px-3 text-center text-slate-500 italic">
                                            No approved marks for this student.
                                        </td>
                                    </tr>
                                ) : null}
                                {computedScholastics.map((sub, i) => {
                                    const pct = Math.round((sub.marks / sub.maxMarks) * 100)
                                    const grade = getGradeFromPercentage(pct)
                                    return (
                                        <tr key={i} className="hover:bg-slate-50">
                                            <td className="py-2.5 px-3 font-bold text-slate-900">
                                                1a{i + 1}. {sub.subject}
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-blue-900">
                                                {sub.marks}
                                            </td>
                                            <td className="py-2.5 px-3 text-center text-slate-500">
                                                {sub.maxMarks}
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                                                {grade}
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-purple-900">
                                                {sub.points}
                                            </td>
                                            <td className="py-2.5 px-3 text-center font-bold text-emerald-800">
                                                {sub.credits}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-600 text-[11px]">
                                                {sub.teacher}
                                            </td>
                                        </tr>
                                    )
                                })}
                                <tr className="bg-slate-50/70">
                                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                                        1b. BFIT ({bfitData.name})
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-bold">{bfitData.marks}</td>
                                    <td className="py-2.5 px-3 text-center text-slate-500">{bfitData.maxMarks}</td>
                                    <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                                        {getGradeFromPercentage(Math.round(((Number(bfitData.marks) || 0) / (Number(bfitData.maxMarks) || 20)) * 100))}
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-bold">{bfitData.points}</td>
                                    <td className="py-2.5 px-3 text-center font-bold">{bfitData.credits}</td>
                                    <td className="py-2.5 px-3 text-slate-600 text-[11px]">{bfitData.faculty || '—'}</td>
                                </tr>
                                <tr className="bg-slate-50/70">
                                    <td className="py-2.5 px-3 font-semibold text-slate-800">
                                        1c. CCA ({ccaData.name})
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-bold">{ccaData.marks}</td>
                                    <td className="py-2.5 px-3 text-center text-slate-500">{ccaData.maxMarks}</td>
                                    <td className="py-2.5 px-3 text-center font-bold text-emerald-700">
                                        {getGradeFromPercentage(Math.round(((Number(ccaData.marks) || 0) / (Number(ccaData.maxMarks) || 20)) * 100))}
                                    </td>
                                    <td className="py-2.5 px-3 text-center font-bold">{ccaData.points}</td>
                                    <td className="py-2.5 px-3 text-center font-bold">{ccaData.credits}</td>
                                    <td className="py-2.5 px-3 text-slate-600 text-[11px]">{ccaData.faculty || '—'}</td>
                                </tr>
                                <tr className="bg-blue-50/90 font-bold text-blue-950 border-t-2 border-slate-300">
                                    <td className="py-3 px-3 font-black">
                                        1. Scholastics Consolidated [1a + 1b + 1c]
                                    </td>
                                    <td colSpan={3} className="py-3 px-3 text-center text-xs font-black">
                                        Total Marks: {totalMarks} / {maxTotalMarks} ({overallPercentage}%)
                                    </td>
                                    <td className="py-3 px-3 text-center text-xs font-black text-purple-900">
                                        {totalEarnedPoints} / 208 Pts
                                    </td>
                                    <td className="py-3 px-3 text-center text-xs font-black text-emerald-800">
                                        Passed
                                    </td>
                                    <td className="py-3 px-3 text-emerald-800 font-black">
                                        Validated
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Section 2: Subject Faculty & Class Mentor Feedback */}
                <div className="mb-6 p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-2.5">
                    <h4 className="font-bold text-slate-900 uppercase text-[11px] tracking-wider border-b border-slate-200 pb-1">
                        Scholastics — Faculty Remarks &amp; Development Appraisal
                    </h4>
                    <p className="text-slate-500 italic pt-1">
                        {approvedMarks.length
                            ? 'Faculty remarks will appear here when entered with approved marks.'
                            : 'No approved marks yet — remarks stay blank.'}
                    </p>
                </div>

                {/* Section 3: Co-Scholastics Activities */}
                <div className="mb-8">
                    <div className="flex items-center justify-between border-b-2 border-purple-900 pb-1.5 mb-3">
                        <h3 className="text-sm font-black text-purple-950 uppercase tracking-wide flex items-center gap-2">
                            <Sparkles size={16} className="text-purple-700" />
                            2. Co-Scholastics &amp; Student Enrichment Activities
                        </h3>
                        <span className="text-[11px] font-bold text-purple-800 bg-purple-50 px-2.5 py-0.5 rounded">
                            Enrichment Framework
                        </span>
                    </div>
                    <div className="overflow-x-auto border border-slate-300 rounded-lg p-4 text-xs text-slate-500 italic">
                        No co-scholastic entries on file.
                    </div>
                </div>

                {/* Signatures & Certification Footer */}
                <div className="pt-8 border-t-2 border-slate-900 grid grid-cols-2 gap-8 items-end text-center">
                    <div>
                        <div className="font-serif text-base font-bold text-slate-800 mb-1 italic">
                            {activeStudentProfile.classMentor}
                        </div>
                        <div className="border-t border-slate-400 pt-1">
                            <span className="font-bold text-xs text-slate-900 block">Class Mentor</span>
                            <span className="text-[10px] text-slate-500">Verified Assessment Entry</span>
                        </div>
                    </div>
                    <div>
                        <div className="font-serif text-base font-bold text-slate-800 mb-1 italic">
                            {activeStudentProfile.principalName}
                        </div>
                        <div className="border-t border-slate-400 pt-1">
                            <span className="font-bold text-xs text-slate-900 block">Principal</span>
                            <span className="text-[10px] text-slate-500">Authorized School Signatory</span>
                        </div>
                    </div>
                </div>
            </div>
            ) : null}
        </section>
    )
}

export default ReportCardGenerator
