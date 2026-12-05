import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import ClassWeightagePanel from '../ExamSchedule/ClassWeightagePanel'
import { decideApprovalApi } from '../../services/approvalsApi'
import {
    canUseExamsApi,
    createMarksBatchApi,
    getMarksBatchApi,
    listExamsApi,
    listMarksBatchesApi,
    mapExamFromApi,
    mapMarksBatchFromApi,
    requestMarksCorrectionApi,
    submitMarksBatchApi,
    updateMarksBatchEntriesApi,
} from '../../services/examsApi'
import { listStudentsApi } from '../../services/studentsApi'

const inputClass = 'text-sm border border-[#D9D9D9] rounded-md px-2 py-2 w-full bg-white'

const roleCode = (role) => String(role || '').trim().toLowerCase()

const statusLabel = (batch) => {
    if (batch.status === 'published') return 'Published'
    if (batch.status === 'denied') return 'Denied'
    if (batch.status === 'draft') return 'Draft'
    if (batch.awaitingRole) return `Waiting for ${batch.awaitingRole}`
    return batch.status || 'Submitted'
}

const ServerMarksWorkspace = ({ mode = 'entry', role = 'teacher' }) => {
    const [exams, setExams] = useState([])
    const [batches, setBatches] = useState([])
    const [batchDetails, setBatchDetails] = useState([])
    const [students, setStudents] = useState([])
    const [examId, setExamId] = useState('')
    const [subject, setSubject] = useState('')
    const [section, setSection] = useState('')
    const [maxMarks, setMaxMarks] = useState('100')
    const [marks, setMarks] = useState({})
    const [reason, setReason] = useState('')
    const [denyReason, setDenyReason] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const reload = async () => {
        const [examRows, batchRows] = await Promise.all([
            listExamsApi({ status: 'approved' }),
            listMarksBatchesApi(mode === 'entry' ? { mine: true } : {}),
        ])
        setExams(examRows.map(mapExamFromApi))
        setBatches(batchRows.map(mapMarksBatchFromApi))
    }

    useEffect(() => {
        if (!canUseExamsApi()) {
            setLoading(false)
            return undefined
        }
        let cancelled = false
        reload()
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'Marks could not be loaded.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => { cancelled = true }
    }, [mode])

    const exam = exams.find((row) => row.id === examId) || null

    useEffect(() => {
        if (!exam) return
        if (exam.section) setSection(String(exam.section))
        const firstSubject = (exam.timelines || []).find((row) => row?.subject)?.subject
        if (firstSubject) setSubject((current) => current || firstSubject)
    }, [exam])

    useEffect(() => {
        if (mode !== 'entry' || batches.length === 0) {
            if (mode === 'entry' && batches.length === 0) setBatchDetails([])
            return undefined
        }
        let cancelled = false
        Promise.all(batches.map((batch) => getMarksBatchApi(batch.id).then(mapMarksBatchFromApi)))
            .then((rows) => {
                if (!cancelled) setBatchDetails(rows)
            })
            .catch(() => {
                if (!cancelled) setBatchDetails([])
            })
        return () => { cancelled = true }
    }, [mode, batches])

    useEffect(() => {
        if (!exam?.className) {
            setStudents([])
            return undefined
        }
        let cancelled = false
        listStudentsApi({ className: exam.className })
            .then((rows) => {
                if (cancelled) return
                const placed = (Array.isArray(rows) ? rows : []).filter((row) => {
                    const sameSection = !section || String(row.section || '').toLowerCase() === section.toLowerCase()
                    const placedStatus = !row.placementStatus || row.placementStatus === 'placed'
                    return sameSection && placedStatus
                })
                setStudents(placed)
            })
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'Students could not be loaded.')
            })
        return () => { cancelled = true }
    }, [exam?.className, section])

    const matchingBatch = useMemo(() => batchDetails.find((batch) => (
        batch.examId === examId
        && batch.subject === subject
        && String(batch.section || '') === String(section || '')
        && batch.status !== 'denied'
    )), [batchDetails, examId, section, subject])

    useEffect(() => {
        if (!matchingBatch?.entries?.length) return
        const next = {}
        matchingBatch.entries.forEach((entry) => {
            if (entry.studentId && entry.marks != null) next[entry.studentId] = String(entry.marks)
        })
        setMarks((current) => ({ ...next, ...current }))
    }, [matchingBatch?.id, matchingBatch?.status])

    const entriesFromForm = () => students.map((student) => ({
        studentId: String(student.id),
        marks: marks[student.id] === '' || marks[student.id] == null ? null : Number(marks[student.id]),
        absent: false,
    }))

    const saveDraft = async () => {
        setSaving(true)
        setError('')
        try {
            const entries = entriesFromForm().filter((row) => row.marks != null && !Number.isNaN(row.marks))
            if (!entries.length) {
                setError('Enter marks for at least one student.')
                return
            }
            let batch = matchingBatch
            if (!batch) {
                batch = mapMarksBatchFromApi(await createMarksBatchApi({
                    examId,
                    subject: subject.trim(),
                    section: section || null,
                    maxMarks: Number(maxMarks),
                    entries,
                }))
            } else if (batch.status === 'draft') {
                batch = mapMarksBatchFromApi(await updateMarksBatchEntriesApi(batch.id, entries))
            } else if (batch.status === 'published') {
                setError('Published marks cannot be edited directly. Submit a correction request for the Principal and Director.')
                return
            } else {
                setError('Submitted marks are locked until they are denied.')
                return
            }
            await reload()
            toast.success('Marks saved on the server.')
            return batch
        } catch (err) {
            setError(err?.message || 'Marks were not saved.')
            return null
        } finally {
            setSaving(false)
        }
    }

    const submit = async () => {
        const batch = await saveDraft()
        if (!batch?.id) return
        setSaving(true)
        try {
            await submitMarksBatchApi(batch.id)
            await reload()
            toast.success('Marks submitted. They now wait for the next approver.')
        } catch (err) {
            setError(err?.message || 'Marks were not submitted.')
        } finally {
            setSaving(false)
        }
    }

    const correct = async () => {
        if (!matchingBatch || matchingBatch.status !== 'published') {
            setError('A correction can be requested only after the marks are published.')
            return
        }
        if (!reason.trim()) {
            setError('A correction needs a reason.')
            return
        }
        setSaving(true)
        setError('')
        try {
            const entries = entriesFromForm().filter((row) => row.marks != null && !Number.isNaN(row.marks))
            await requestMarksCorrectionApi(matchingBatch.id, { reason: reason.trim(), entries })
            await reload()
            toast.success('Correction sent to the Principal, then the Director.')
        } catch (err) {
            setError(err?.message || 'The correction was not saved.')
        } finally {
            setSaving(false)
        }
    }

    const decide = async (batch, decision) => {
        if (!batch.approvalId) return
        if (decision === 'deny' && !denyReason.trim()) {
            setError('A reason is required to deny.')
            return
        }
        setSaving(true)
        setError('')
        try {
            await decideApprovalApi(batch.approvalId, { decision, comment: decision === 'deny' ? denyReason.trim() : '' })
            setDenyReason('')
            await reload()
            toast.success(decision === 'approve' ? 'Decision saved.' : 'Batch denied. It stays frozen.')
        } catch (err) {
            setError(err?.message || 'The decision was not saved.')
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <p className='text-sm text-[#667085] p-4'>Loading marks from the server…</p>

    if (mode === 'approve') {
        const mine = roleCode(role)
        const queue = batches.filter((batch) => batch.status === 'submitted' || batch.status === 'published' || batch.status === 'denied')
        return (
            <section className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
                <h2 className='text-xl font-semibold'>Marks approval</h2>
                <p className='text-sm text-[#667085]'>Teacher, then Coordinator, Principal, and Director. A denied batch stays frozen.</p>
                {error && <p role='alert' className='text-sm text-rose-700'>{error}</p>}
                <textarea value={denyReason} onChange={(event) => setDenyReason(event.target.value)} placeholder='Denial reason' className={inputClass} />
                {queue.length === 0 && <p className='text-sm text-[#667085]'>No server mark batches are waiting.</p>}
                <ul className='space-y-3'>
                    {queue.map((batch) => {
                        const waiting = roleCode(batch.awaitingRole) === mine && batch.status === 'submitted'
                        return (
                            <li key={batch.id} className='border border-[#E4E7EC] rounded-lg p-3 text-sm'>
                                <p className='font-medium text-[#1E1E1E]'>{batch.examName} · {batch.subject} · {batch.className} {batch.section}</p>
                                <p className='text-[#667085]'>
                                    {statusLabel(batch)} ·{' '}
                                    {batch.entryCount ?? batch.entries?.length ?? 0} students · {batch.teacherName}
                                </p>
                                {waiting && (
                                    <div className='flex gap-2 mt-2'>
                                        <button type='button' disabled={saving} onClick={() => decide(batch, 'approve')} className='bg-[#515DEF] text-white px-3 py-1.5 rounded-md cursor-pointer'>Approve</button>
                                        <button type='button' disabled={saving} onClick={() => decide(batch, 'deny')} className='border border-rose-600 text-rose-700 px-3 py-1.5 rounded-md cursor-pointer'>Deny</button>
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </section>
        )
    }

    return (
        <section className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
            <h2 className='text-xl font-semibold'>Mark entry</h2>
            <p className='text-sm text-[#667085]'>Marks are stored on the server for the approved exam. Published marks need a correction request.</p>
            {batchDetails.length > 0 && (
                <div className='rounded-lg border border-[#E4E7EC] p-3 space-y-2'>
                    <h3 className='text-sm font-medium text-[#1E1E1E]'>Saved marks</h3>
                    {batchDetails.map((batch) => (
                        <div key={batch.id} className='text-sm text-[#667085]'>
                            <p className='font-medium text-[#1E1E1E]'>{batch.examName} · {batch.subject} · {batch.className} {batch.section} · {statusLabel(batch)}</p>
                            <ul>
                                {(batch.entries || []).map((entry) => (
                                    <li key={entry.studentId}>{entry.studentName || entry.admissionNumber}: {entry.marks == null ? '—' : entry.marks}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            )}
            <ClassWeightagePanel className={exam?.className || ''} />
            {error && <p role='alert' className='text-sm text-rose-700'>{error}</p>}
            <div className='grid grid-cols-1 md:grid-cols-4 gap-3'>
                <select className={inputClass} value={examId} onChange={(event) => setExamId(event.target.value)}>
                    <option value=''>Approved exam</option>
                    {exams.map((row) => (
                        <option key={row.id} value={row.id}>{row.name} · {row.className} {row.section}</option>
                    ))}
                </select>
                <input className={inputClass} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder='Subject' />
                <input className={inputClass} value={section} onChange={(event) => setSection(event.target.value)} placeholder='Section' />
                <input className={inputClass} value={maxMarks} onChange={(event) => setMaxMarks(event.target.value)} placeholder='Max marks' />
            </div>
            {matchingBatch && (
                <p className='text-sm text-[#667085]'>Existing batch: {statusLabel(matchingBatch)}</p>
            )}
            <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                    <thead className='bg-[#EDEEF5] text-xs text-[#0C1E5B]'>
                        <tr>
                            <th className='px-2 py-2 text-left'>Student</th>
                            <th className='px-2 py-2 text-left'>Admission</th>
                            <th className='px-2 py-2 text-left'>Marks</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.length === 0 ? (
                            <tr><td colSpan={3} className='px-2 py-6 text-center text-[#667085]'>Choose an approved exam to load placed students.</td></tr>
                        ) : students.map((student) => (
                            <tr key={student.id} className='border-b border-[#F2F4F7]'>
                                <td className='px-2 py-2'>{student.fullName || student.name}</td>
                                <td className='px-2 py-2'>{student.admissionNumber || student.admissionNo}</td>
                                <td className='px-2 py-2'>
                                    <input
                                        type='number'
                                        className={inputClass}
                                        value={marks[student.id] ?? ''}
                                        onChange={(event) => setMarks((current) => ({ ...current, [student.id]: event.target.value }))}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className='flex flex-wrap gap-2'>
                <button type='button' disabled={saving || !examId || !subject} onClick={submit} className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-60'>Save and submit</button>
            </div>
            <div className='border-t border-[#E4E7EC] pt-3 space-y-2'>
                <h3 className='font-medium'>Correction after publish</h3>
                <textarea className={inputClass} value={reason} onChange={(event) => setReason(event.target.value)} placeholder='Reason for the correction' />
                <button type='button' disabled={saving} onClick={correct} className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer'>Request correction</button>
            </div>
        </section>
    )
}

export default ServerMarksWorkspace
