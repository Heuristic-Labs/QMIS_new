import React, { useEffect, useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import {
    hydrateEnrolledStudentsFromApi,
    getAllEnrolledStudents,
} from '../StudentDatabase/enrolledStudentsData'
import { isApiStudentsEnabled } from '../../services/apiClient'
import {
    canUseExamsApi,
    getMarksBatchApi,
    listExamsApi,
    listMarksBatchesApi,
    mapExamFromApi,
    mapMarksBatchFromApi,
} from '../../services/examsApi'
import { canUseResultsApi, getStudentResultsApi } from '../../services/resultsApi'

const selectClass = 'border border-[#D9D9D9] rounded-md px-2 py-2 text-sm bg-white min-w-[12rem]'

/**
 * Campus-wide student performance analytics from live exams / marks / results.
 * Used by Principal (and Coordinator when routed).
 */
export default function LiveAcademicAnalyticsPage() {
    const [students, setStudents] = useState([])
    const [batches, setBatches] = useState([])
    const [examsById, setExamsById] = useState({})
    const [publishedExams, setPublishedExams] = useState([])
    const [studentId, setStudentId] = useState('')
    const [classFilter, setClassFilter] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                if (isApiStudentsEnabled()) await hydrateEnrolledStudentsFromApi()
                const all = getAllEnrolledStudents()
                if (cancelled) return
                setStudents(all)

                if (!canUseExamsApi()) {
                    setBatches([])
                    setExamsById({})
                    return
                }
                const [examRows, batchSummaries] = await Promise.all([
                    listExamsApi(),
                    listMarksBatchesApi(),
                ])
                if (cancelled) return
                const examMap = {}
                examRows.map(mapExamFromApi).forEach((exam) => {
                    examMap[exam.id] = exam
                })
                setExamsById(examMap)

                const detailed = await Promise.all(
                    (Array.isArray(batchSummaries) ? batchSummaries : []).slice(0, 40).map((row) =>
                        getMarksBatchApi(row.id).catch(() => null),
                    ),
                )
                if (cancelled) return
                setBatches(detailed.filter(Boolean).map(mapMarksBatchFromApi))
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Could not load analytics.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [])

    const classOptions = useMemo(
        () => [...new Set(students.map((s) => s.className).filter(Boolean))].sort(),
        [students],
    )

    const filteredStudents = useMemo(() => {
        if (!classFilter) return students
        return students.filter((s) => String(s.className) === String(classFilter))
    }, [students, classFilter])

    useEffect(() => {
        if (!studentId && filteredStudents[0]) setStudentId(String(filteredStudents[0].id))
        if (studentId && !filteredStudents.some((s) => String(s.id) === String(studentId))) {
            setStudentId(filteredStudents[0] ? String(filteredStudents[0].id) : '')
        }
    }, [filteredStudents, studentId])

    useEffect(() => {
        let cancelled = false
        if (!studentId || !canUseResultsApi()) {
            setPublishedExams([])
            return undefined
        }
        getStudentResultsApi(studentId)
            .then((payload) => {
                if (!cancelled) setPublishedExams(Array.isArray(payload?.exams) ? payload.exams : [])
            })
            .catch(() => {
                if (!cancelled) setPublishedExams([])
            })
        return () => {
            cancelled = true
        }
    }, [studentId])

    const series = useMemo(() => {
        if (!studentId) return { labels: [], scores: [], averages: [], rows: [] }
        const points = []
        const seen = new Set()

        batches.forEach((batch) => {
            const entry = (batch.entries || []).find((item) => String(item.studentId) === String(studentId))
            if (!entry || entry.absent || entry.marks == null || !batch.maxMarks) return
            const scored = (Number(entry.marks) / Number(batch.maxMarks)) * 100
            const classMarks = (batch.entries || [])
                .filter((item) => !item.absent && item.marks != null)
                .map((item) => (Number(item.marks) / Number(batch.maxMarks)) * 100)
            const classAvg = classMarks.length
                ? classMarks.reduce((sum, value) => sum + value, 0) / classMarks.length
                : null
            const exam = examsById[batch.examId]
            const label = exam?.name || batch.examName || batch.subject || 'Exam'
            const key = `${batch.id}:${batch.subject}`
            if (seen.has(key)) return
            seen.add(key)
            points.push({
                label,
                subject: batch.subject || '',
                score: Math.round(scored * 10) / 10,
                average: classAvg == null ? null : Math.round(classAvg * 10) / 10,
                status: batch.status,
            })
        })

        publishedExams.forEach((exam) => {
            const subjects = Array.isArray(exam.subjects) ? exam.subjects : []
            if (subjects.length) {
                subjects.forEach((subject) => {
                    if (subject.absent || subject.marks == null || !subject.maxMarks) return
                    const key = `pub:${exam.examId}:${subject.subject}`
                    if (seen.has(key)) return
                    seen.add(key)
                    const scored = (Number(subject.marks) / Number(subject.maxMarks)) * 100
                    points.push({
                        label: exam.examName || 'Exam',
                        subject: subject.subject || '',
                        score: Math.round(scored * 10) / 10,
                        average: null,
                        status: 'published',
                    })
                })
            } else if (exam.percentage != null) {
                const key = `pub:${exam.examId}:overall`
                if (seen.has(key)) return
                seen.add(key)
                points.push({
                    label: exam.examName || 'Exam',
                    subject: 'Overall',
                    score: Math.round(Number(exam.percentage) * 10) / 10,
                    average: null,
                    status: 'published',
                })
            }
        })

        return {
            labels: points.map((item) => item.label),
            scores: points.map((item) => item.score),
            averages: points.map((item) => item.average),
            rows: points,
        }
    }, [batches, examsById, publishedExams, studentId])

    const option = useMemo(() => ({
        color: ['#515DEF', '#B4C4FF'],
        tooltip: { trigger: 'axis' },
        legend: { data: ['Student score', 'Class average'] },
        xAxis: { type: 'category', data: series.labels.length ? series.labels : ['No exams'] },
        yAxis: { type: 'value', min: 0, max: 100 },
        series: [
            { name: 'Student score', type: 'line', data: series.scores },
            { name: 'Class average', type: 'line', data: series.averages },
        ],
    }), [series])

    const avgScore = series.scores.length
        ? Math.round((series.scores.reduce((a, b) => a + b, 0) / series.scores.length) * 10) / 10
        : null

    const selected = filteredStudents.find((row) => String(row.id) === String(studentId))

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4 space-y-3'>
                <h2 className='text-xl font-semibold text-slate-900'>Performance analytics</h2>
                <p className='text-sm text-[#667085]'>
                    Live exam marks and published results for enrolled students. Empty charts mean no scored batches yet — not sample data.
                </p>
                {error ? <p className='text-sm text-rose-600'>{error}</p> : null}
                <div className='flex flex-wrap gap-3'>
                    <label className='text-sm text-slate-600'>
                        Class
                        <select
                            className={`${selectClass} block mt-1`}
                            value={classFilter}
                            onChange={(e) => setClassFilter(e.target.value)}
                        >
                            <option value=''>All classes</option>
                            {classOptions.map((name) => (
                                <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </label>
                    <label className='text-sm text-slate-600'>
                        Student
                        <select
                            className={`${selectClass} block mt-1`}
                            value={studentId}
                            onChange={(e) => setStudentId(e.target.value)}
                            disabled={loading || !filteredStudents.length}
                        >
                            {!filteredStudents.length ? (
                                <option value=''>No students</option>
                            ) : (
                                filteredStudents.map((row) => (
                                    <option key={row.id} value={row.id}>
                                        {row.name} · {row.classSection || row.className}
                                    </option>
                                ))
                            )}
                        </select>
                    </label>
                </div>
                {selected ? (
                    <p className='text-xs text-slate-500'>
                        {selected.name} · {selected.classSection || `${selected.className} ${selected.section || ''}`.trim()}
                        {avgScore != null ? ` · Average ${avgScore}%` : ''}
                    </p>
                ) : null}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                {loading ? (
                    <p className='text-sm text-slate-500'>Loading analytics…</p>
                ) : (
                    <ReactECharts option={option} style={{ height: 320 }} />
                )}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <table className='w-full text-sm'>
                    <thead className='text-xs bg-[#EDEEF5]'>
                        <tr>
                            {['Exam', 'Subject', 'Score %', 'Class avg %', 'Status'].map((label) => (
                                <th key={label} className='px-2 py-3 text-left'>{label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {series.rows.length === 0 ? (
                            <tr>
                                <td colSpan={5} className='px-2 py-6 text-center text-slate-400'>
                                    No scored exams for this student yet.
                                </td>
                            </tr>
                        ) : (
                            series.rows.map((row, index) => (
                                <tr key={`${row.label}-${row.subject}-${index}`} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-3'>{row.label}</td>
                                    <td className='px-2 py-3'>{row.subject || '—'}</td>
                                    <td className='px-2 py-3 font-semibold'>{row.score}</td>
                                    <td className='px-2 py-3'>{row.average ?? '—'}</td>
                                    <td className='px-2 py-3'>{row.status || '—'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    )
}
