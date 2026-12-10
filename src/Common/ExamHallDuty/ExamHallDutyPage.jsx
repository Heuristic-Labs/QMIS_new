import React, { useEffect, useMemo, useState } from 'react'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import ExportModal from '../CommonComponents/ExportModal'
import { IntegrationNotice } from '../ui'
import { useAuth } from '../../context/AuthContext'
import { listExamsApi } from '../../services/examsApi'
import { listAcademicsCollectionApi } from '../../services/academicsApi'
import {
    addExamHallDuty,
    EXAM_HALL_DUTIES_UPDATED_EVENT,
    filterExamHallDuties,
    getDutySubjectOptions,
    getExamHallDuties,
    hydrateExamHallDutiesFromApi,
} from './examHallDutyData'

const emptyForm = {
    examId: '',
    examName: '',
    subject: '',
    className: 'Grade 6',
    section: 'A',
    teacherEmail: '',
    teacherName: '',
    employeeId: '',
    examDate: '',
    hallNumber: '',
    buildingName: '',
    floorNumber: '',
    reportingTime: '',
    examStartTime: '10:30',
    examEndTime: '12:30',
    session: 'FN',
}

const ExamHallDutyPage = ({ canWrite = false }) => {
    const { name: authName, email: authEmail } = useAuth()
    const [records, setRecords] = useState([])
    const [loadState, setLoadState] = useState('loading')
    const [search, setSearch] = useState('')
    const [subject, setSubject] = useState('')
    const [fromDate, setFromDate] = useState(null)
    const [toDate, setToDate] = useState(null)
    const [entriesPerPage, setEntriesPerPage] = useState(10)
    const [page, setPage] = useState(1)
    const [exportModal, setExportModal] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState(emptyForm)
    const [formError, setFormError] = useState('')
    const [exams, setExams] = useState([])
    const [teachers, setTeachers] = useState([])

    useEffect(() => {
        let cancelled = false
        const sync = () => {
            if (!cancelled) setRecords(getExamHallDuties())
        }
        setLoadState('loading')
        hydrateExamHallDutiesFromApi()
            .then((ok) => {
                if (!cancelled) setLoadState(ok ? 'connected' : 'failed')
            })
            .finally(sync)
        window.addEventListener(EXAM_HALL_DUTIES_UPDATED_EVENT, sync)
        return () => {
            cancelled = true
            window.removeEventListener(EXAM_HALL_DUTIES_UPDATED_EVENT, sync)
        }
    }, [])

    useEffect(() => {
        if (!canWrite) return undefined
        let cancelled = false
        Promise.all([
            listExamsApi().catch(() => []),
            listAcademicsCollectionApi('teacher-allocations').catch(() => []),
        ]).then(([examRows, allocRows]) => {
            if (cancelled) return
            setExams(Array.isArray(examRows) ? examRows : [])
            const mapped = (Array.isArray(allocRows) ? allocRows : [])
                .map((row) => ({
                    email: String(row.email || row.teacherEmail || '').trim(),
                    name: String(row.teacherName || row.name || row.fullName || '').trim(),
                    employeeId: String(row.employeeId || row.id || '').trim(),
                }))
                .filter((row) => row.email || row.name || row.employeeId)
            setTeachers(mapped)
        })
        return () => { cancelled = true }
    }, [canWrite])

    const subjects = useMemo(() => getDutySubjectOptions(records), [records])

    const filtered = useMemo(
        () => filterExamHallDuties(records, { search, subject, fromDate, toDate }),
        [records, search, subject, fromDate, toDate],
    )

    const totalPages = Math.max(1, Math.ceil(filtered.length / entriesPerPage))
    const pageSafe = Math.min(page, totalPages)
    const pageRows = filtered.slice((pageSafe - 1) * entriesPerPage, pageSafe * entriesPerPage)

    const clearFilters = () => {
        setSearch('')
        setSubject('')
        setFromDate(null)
        setToDate(null)
        setPage(1)
    }

    const updateForm = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

    const onExamPick = (examId) => {
        const exam = exams.find((row) => String(row.id) === String(examId))
        setForm((prev) => ({
            ...prev,
            examId,
            examName: exam?.name || prev.examName,
            className: exam?.className || prev.className,
            section: exam?.section || prev.section || 'A',
            examDate: exam?.startDate || prev.examDate,
        }))
    }

    const onTeacherPick = (email) => {
        const teacher = teachers.find((row) => row.email === email) || {}
        setForm((prev) => ({
            ...prev,
            teacherEmail: email,
            teacherName: teacher.name || email,
            employeeId: teacher.employeeId || '',
        }))
    }

    const handleSave = async () => {
        setFormError('')
        if (!form.examName.trim() || !form.hallNumber.trim() || !form.examDate.trim()) {
            setFormError('Exam name, date and hall number are required.')
            return
        }
        if (!form.teacherEmail.trim() && !form.teacherName.trim()) {
            setFormError('Assign a teacher.')
            return
        }
        setSaving(true)
        try {
            await addExamHallDuty(form, {
                assignedBy: authName || authEmail || 'Coordinator',
            })
            toast.success('Exam hall duty saved.')
            setForm(emptyForm)
            setShowForm(false)
            setRecords(getExamHallDuties())
        } catch (error) {
            setFormError(error?.message || 'Could not save the duty.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section>
            {loadState === 'failed' ? (
                <IntegrationNotice
                    state='failed'
                    title='Could not load exam hall duties'
                    description='Duties are stored on the server. Sign in with a live campus session and try again.'
                />
            ) : null}
            {!canWrite ? (
                <IntegrationNotice
                    state='connected'
                    title='Read-only exam hall duties'
                    description='Teachers can view duties assigned to them. Coordinators post new duties from their Exam Hall Duty screen.'
                />
            ) : null}

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex justify-between md:items-center sm:items-stretch md:flex-row sm:flex-col flex-col gap-y-4'>
                    <button
                        type='button'
                        onClick={clearFilters}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-1.5 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                    {canWrite ? (
                        <button
                            type='button'
                            onClick={() => setShowForm((open) => !open)}
                            className='bg-[#0C1E5B] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                        >
                            <Plus size={16} />
                            {showForm ? 'Hide form' : 'Post duty'}
                        </button>
                    ) : null}
                </div>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:mt-8 mt-2'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='ehd-search' className='text-base font-medium text-[#808080]'>Search</label>
                        <input
                            id='ehd-search'
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                            placeholder='Duty ID, exam name, hall...'
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        />
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='ehd-subject' className='text-base font-medium text-[#808080]'>Subject</label>
                        <select
                            id='ehd-subject'
                            value={subject}
                            onChange={(e) => { setSubject(e.target.value); setPage(1) }}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-2 w-full'
                        >
                            <option value=''>All</option>
                            {subjects.map((name) => (
                                <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>From</label>
                        <div className='relative w-full'>
                            <DatePicker
                                selected={fromDate}
                                onChange={(date) => { setFromDate(date); setPage(1) }}
                                isClearable
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#808080]'>To</label>
                        <div className='relative'>
                            <DatePicker
                                selected={toDate}
                                onChange={(date) => { setToDate(date); setPage(1) }}
                                isClearable
                                className='w-full text-sm text-[#808080] border border-[#D9D9D9] rounded-md px-3 py-2 pr-10 focus:outline-none'
                            />
                            <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                        </div>
                    </div>
                </div>
            </div>

            {canWrite && showForm ? (
                <div className='bg-white rounded-2xl shadow-md p-4 mt-6 space-y-4'>
                    <h2 className='text-xl font-medium text-black'>Post exam hall duty</h2>
                    {formError ? <p className='text-sm text-[#D32F2F]'>{formError}</p> : null}
                    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Exam</label>
                            <select
                                value={form.examId}
                                onChange={(e) => onExamPick(e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            >
                                <option value=''>Select exam (optional)</option>
                                {exams.map((exam) => (
                                    <option key={exam.id} value={exam.id}>
                                        {exam.name} · {exam.className}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Exam name *</label>
                            <input
                                value={form.examName}
                                onChange={(e) => updateForm('examName', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Teacher *</label>
                            <select
                                value={form.teacherEmail}
                                onChange={(e) => onTeacherPick(e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            >
                                <option value=''>Select allocated teacher</option>
                                {teachers.map((teacher) => (
                                    <option key={teacher.email || teacher.employeeId} value={teacher.email || teacher.employeeId}>
                                        {teacher.name || teacher.email || teacher.employeeId}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Class *</label>
                            <input
                                value={form.className}
                                onChange={(e) => updateForm('className', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Section *</label>
                            <input
                                value={form.section}
                                onChange={(e) => updateForm('section', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Subject</label>
                            <input
                                value={form.subject}
                                onChange={(e) => updateForm('subject', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                                placeholder='Mathematics'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Exam date *</label>
                            <input
                                type='date'
                                value={form.examDate}
                                onChange={(e) => updateForm('examDate', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Hall number *</label>
                            <input
                                value={form.hallNumber}
                                onChange={(e) => updateForm('hallNumber', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Building</label>
                            <input
                                value={form.buildingName}
                                onChange={(e) => updateForm('buildingName', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Floor</label>
                            <input
                                value={form.floorNumber}
                                onChange={(e) => updateForm('floorNumber', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Reporting time</label>
                            <input
                                value={form.reportingTime}
                                onChange={(e) => updateForm('reportingTime', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                                placeholder='09:30'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Exam start *</label>
                            <input
                                value={form.examStartTime}
                                onChange={(e) => updateForm('examStartTime', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label className='text-sm font-medium text-[#808080]'>Exam end *</label>
                            <input
                                value={form.examEndTime}
                                onChange={(e) => updateForm('examEndTime', e.target.value)}
                                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                            />
                        </div>
                    </div>
                    <button
                        type='button'
                        disabled={saving}
                        onClick={handleSave}
                        className='bg-[#515DEF] text-white text-sm px-5 py-2 rounded-md disabled:opacity-60'
                    >
                        {saving ? 'Saving…' : 'Save duty'}
                    </button>
                </div>
            ) : null}

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Exam Hall Duty List</h2>
                    <button
                        type='button'
                        onClick={() => setExportModal(true)}
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md hover:opacity-90 transition-all duration-200 cursor-pointer flex items-center gap-x-2'
                    >
                        <Download size={16} />
                        Export
                    </button>
                </div>
                <div className='flex gap-x-2 items-center my-2'>
                    <select
                        value={entriesPerPage}
                        onChange={(e) => { setEntriesPerPage(Number(e.target.value)); setPage(1) }}
                        className='px-2 py-1.5 bg-white text-[#515DEF] border border-[#515DEF] rounded-md'
                    >
                        {[10, 20, 30, 40, 50].map((n) => (
                            <option key={n} value={n}>{n}</option>
                        ))}
                    </select>
                    <span className='text-sm font-normal text-[#515DEF]'>Entries Per Page</span>
                </div>
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Duty ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Teacher Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Employee ID</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Exam Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Class</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Exam Date</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Hall Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Building Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Floor Number</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Reporting Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Exam Start Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Exam End Time</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Assigned By</th>
                            </tr>
                        </thead>
                        <tbody>
                            {pageRows.length === 0 ? (
                                <tr>
                                    <td colSpan={14} className='px-2 py-8 text-center text-[#667085]'>
                                        {loadState === 'loading' ? 'Loading duties…' : 'No exam hall duties yet.'}
                                    </td>
                                </tr>
                            ) : pageRows.map((record) => (
                                <tr key={record.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                    <td className='px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg'>{record.dutyId}</td>
                                    <td className='px-2 py-4 font-medium text-[#1E1E1E]'>{record.teacherName || record.teacherEmail || '—'}</td>
                                    <td className='px-2 py-4'>{record.employeeId || '—'}</td>
                                    <td className='px-2 py-4'>{record.examName}</td>
                                    <td className='px-2 py-4'>{record.className}{record.section ? `-${record.section}` : ''}</td>
                                    <td className='px-2 py-4'>{record.subject || '—'}</td>
                                    <td className='px-2 py-4'>{record.examDate}</td>
                                    <td className='px-2 py-4'>{record.hallNumber}</td>
                                    <td className='px-2 py-4'>{record.buildingName || '—'}</td>
                                    <td className='px-2 py-4'>{record.floorNumber || '—'}</td>
                                    <td className='px-2 py-4'>{record.reportingTime || '—'}</td>
                                    <td className='px-2 py-4'>{record.examStartTime}</td>
                                    <td className='px-2 py-4'>{record.examEndTime}</td>
                                    <td className='px-2 py-4 rounded-e-lg'>{record.assignedBy || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className='flex justify-between items-center px-4 mt-4'>
                <p className='text-sm font-medium text-[#515DEF]'>
                    Showing {filtered.length === 0 ? 0 : ((pageSafe - 1) * entriesPerPage) + 1}
                    {' '}to {Math.min(pageSafe * entriesPerPage, filtered.length)} of {filtered.length} entries
                </p>
                <div className='flex justify-center gap-x-2 flex-wrap'>
                    <button
                        type='button'
                        disabled={pageSafe <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button type='button' className='size-8 flex justify-center items-center p-2 bg-[#515DEF] text-white border border-[#515DEF] rounded-full'>
                        {pageSafe}
                    </button>
                    <button
                        type='button'
                        disabled={pageSafe >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className='size-8 flex justify-center items-center p-2 bg-white text-[#515DEF] border border-[#E2E8F0] hover:bg-[#515DEF] hover:text-white rounded-full cursor-pointer disabled:opacity-40'
                    >
                        <ChevronRight size={16} />
                    </button>
                </div>
            </div>

            <ExportModal exportModal={exportModal} setExportModal={setExportModal} />
        </section>
    )
}

export default ExamHallDutyPage
