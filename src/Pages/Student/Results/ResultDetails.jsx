import React, { useEffect, useMemo, useState } from 'react'
import { CalendarRange, BadgePercent, BookOpenCheck, CircleCheck, Star } from 'lucide-react'
import ReactECharts from 'echarts-for-react'
import resultImg from '../../../assets/images/result-img.png'
import { useActiveStudent } from '../../../context/ActiveStudentContext'
import { canUseResultsApi, getStudentResultsApi } from '../../../services/resultsApi'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import ListPagination, { PageSizeSelect } from '../../../Common/CommonComponents/ListPagination'
import { useListPagination } from '../../../Common/useListPagination'
import { emptyListMessage } from '../../../Common/listPagination'

const gradeFromPercent = (pct) => {
    if (pct == null || Number.isNaN(Number(pct))) return '—'
    const value = Number(pct)
    if (value >= 90) return 'A+'
    if (value >= 80) return 'A'
    if (value >= 70) return 'B+'
    if (value >= 60) return 'B'
    if (value >= 50) return 'C'
    if (value >= 40) return 'D'
    return 'E'
}

const flattenExamRows = (payload) => {
    const exams = Array.isArray(payload?.exams) ? payload.exams : Array.isArray(payload) ? payload : []
    const rows = []
    exams.forEach((exam) => {
        const subjects = Array.isArray(exam.subjects) ? exam.subjects : []
        if (subjects.length === 0) {
            rows.push({
                id: `${exam.examId || exam.id || 'exam'}-summary`,
                examName: exam.examName || exam.name || '—',
                subject: 'Overall',
                totalMarks: exam.maxTotal ?? '—',
                obtainedMarks: exam.total ?? '—',
                grade: gradeFromPercent(exam.percentage),
                percentage: exam.percentage != null ? `${exam.percentage}%` : '—',
                resultStatus: exam.percentage == null ? '—' : Number(exam.percentage) >= 40 ? 'Pass' : 'Fail',
                teacherRemarks: '—',
                numericPercent: exam.percentage == null ? null : Number(exam.percentage),
            })
            return
        }
        subjects.forEach((subject, index) => {
            const max = subject.maxMarks ?? subject.max ?? null
            const marks = subject.absent ? null : (subject.marks ?? subject.obtained ?? null)
            const pct = max && marks != null ? Math.round((Number(marks) / Number(max)) * 10000) / 100 : null
            rows.push({
                id: `${exam.examId || exam.id || 'exam'}-${subject.subject || subject.name || index}`,
                examName: exam.examName || exam.name || '—',
                subject: subject.subject || subject.name || '—',
                totalMarks: max ?? '—',
                obtainedMarks: subject.absent ? 'Absent' : (marks ?? '—'),
                grade: subject.absent ? 'AB' : (subject.grade || gradeFromPercent(pct)),
                percentage: subject.absent ? '—' : (pct != null ? `${pct}%` : '—'),
                resultStatus: subject.absent ? 'Absent' : (pct == null ? '—' : pct >= 40 ? 'Pass' : 'Fail'),
                teacherRemarks: subject.remarks || '—',
                numericPercent: subject.absent ? null : pct,
            })
        })
    })
    return rows
}

const ResultDetails = () => {
    const { activeStudent } = useActiveStudent()
    const studentId = activeStudent?.id
    const [payload, setPayload] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [examFilter, setExamFilter] = useState('')

    useEffect(() => {
        if (!studentId || !canUseResultsApi()) {
            setPayload(null)
            setError(canUseResultsApi() ? '' : 'Results API is not available while signed out of live mode.')
            return undefined
        }
        let cancelled = false
        setLoading(true)
        setError('')
        getStudentResultsApi(studentId)
            .then((data) => {
                if (!cancelled) setPayload(data || null)
            })
            .catch((err) => {
                if (!cancelled) {
                    setPayload(null)
                    setError(err?.message || 'Results could not be loaded.')
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [studentId])

    const allRows = useMemo(() => flattenExamRows(payload), [payload])
    const examNames = useMemo(
        () => [...new Set(allRows.map((row) => row.examName).filter(Boolean))],
        [allRows],
    )
    const approvedResults = useMemo(
        () => (examFilter ? allRows.filter((row) => row.examName === examFilter) : allRows),
        [allRows, examFilter],
    )
    const pagination = useListPagination(approvedResults, { resetKey: examFilter })

    const summary = useMemo(() => {
        const scored = allRows.filter((row) => row.numericPercent != null)
        const average = scored.length
            ? Math.round((scored.reduce((sum, row) => sum + row.numericPercent, 0) / scored.length) * 100) / 100
            : null
        const highest = scored.reduce((best, row) => {
            if (!best || row.numericPercent > best.numericPercent) return row
            return best
        }, null)
        const examsAppeared = new Set(allRows.map((row) => row.examName)).size
        return {
            examAppeared: examsAppeared,
            averagePercent: average ?? '—',
            highestMark: highest?.obtainedMarks ?? '—',
            highestSubject: highest?.subject || '—',
            overallGrade: gradeFromPercent(average),
            encouragementName: activeStudent?.name || payload?.studentName || 'Student',
            averageNumeric: average,
        }
    }, [allRows, activeStudent?.name, payload?.studentName])

    const performanceCategories = useMemo(() => {
        const buckets = [
            { label: 'Excellent', range: '90 - 100%', min: 90, max: 101, color: '#4CAF50', subjects: 0 },
            { label: 'Very Good', range: '75 - 89%', min: 75, max: 90, color: '#00B0FF', subjects: 0 },
            { label: 'Good', range: '50 - 74%', min: 50, max: 75, color: '#FF9800', subjects: 0 },
            { label: 'Need Improvement', range: '<50%', min: 0, max: 50, color: '#F44336', subjects: 0 },
        ]
        allRows.forEach((row) => {
            if (row.numericPercent == null) return
            const bucket = buckets.find((item) => row.numericPercent >= item.min && row.numericPercent < item.max)
            if (bucket) bucket.subjects += 1
        })
        return buckets
    }, [allRows])

    const chartData = performanceCategories.filter((item) => item.subjects > 0)
    const pieChartOption = useMemo(() => ({
        series: [{
            type: 'pie',
            radius: ['64%', '91%'],
            center: ['50%', '50%'],
            startAngle: 90,
            padAngle: 3,
            silent: true,
            data: chartData.map((item) => ({
                value: item.subjects,
                name: item.label,
                itemStyle: { color: item.color },
            })),
            label: { show: false },
            labelLine: { show: false },
            emphasis: { disabled: true },
        }],
    }), [chartData])

    const bagdeColor = {
        Pass: 'bg-[#4CAF5033] text-[#4CAF50]',
        Fail: 'bg-[#FF000033] text-[#FF0000]',
        Absent: 'bg-[#FF980033] text-[#FF9800]',
    }

    if (!canUseResultsApi()) {
        return (
            <section>
                <IntegrationNotice
                    state='failed'
                    title='Exam results need the live API'
                    description='Sign in with API mode enabled to load published marks for this student.'
                />
            </section>
        )
    }

    return (
        <section>
            {error ? (
                <IntegrationNotice state='failed' title='Results could not be loaded' description={error} className='mb-4' />
            ) : null}

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
                    <div className='bg-[#F0F8FE] border border-[#D2E2F0] rounded-xl p-4'>
                        <div className='flex items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#BFD9F8] p-4'>
                                <CalendarRange className='text-[#515DEF] w-10 h-10' />
                            </div>
                            <div className='flex flex-col gap-y-2'>
                                <h3 className='text-lg font-bold text-[#0C1E5B]'>Exam Appeared</h3>
                                <span className='text-4xl font-bold text-[#0C1E5B]'>{loading ? '…' : summary.examAppeared}</span>
                                <span className='text-sm font-medium text-[#0C1E5B]'>Published exams</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#F1FCF2] border border-[#D1E7CC] rounded-xl p-4'>
                        <div className='flex items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#C7E9C7] p-4'>
                                <BadgePercent className='text-[#0B6D2C] w-10 h-10' />
                            </div>
                            <div className='flex flex-col gap-y-2'>
                                <h3 className='text-lg font-bold text-[#0B6D2C]'>Average Percent</h3>
                                <span className='text-4xl font-bold text-[#0B6D2C]'>{loading ? '…' : `${summary.averagePercent}${summary.averagePercent === '—' ? '' : ' %'}`}</span>
                                <span className='text-sm font-medium text-[#0B6D2C]'>Published subjects</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#FDF3F4] border border-[#F5D7DA] rounded-xl p-4'>
                        <div className='flex items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#F2C9CB] p-4'>
                                <BookOpenCheck className='text-[#980E0F] w-10 h-10' />
                            </div>
                            <div className='flex flex-col gap-y-2'>
                                <h3 className='text-lg font-bold text-[#980E0F]'>Highest Mark</h3>
                                <span className='text-4xl font-bold text-[#980E0F]'>{loading ? '…' : summary.highestMark}</span>
                                <span className='text-sm font-medium text-[#980E0F]'>{summary.highestSubject}</span>
                            </div>
                        </div>
                    </div>
                    <div className='bg-[#F9F7FE] border border-[#DFDDEF] rounded-xl p-4'>
                        <div className='flex items-center gap-4'>
                            <div className='flex items-center justify-center w-20 h-20 rounded-full bg-[#E1D7FD] p-4'>
                                <CircleCheck className='text-[#2515B4] w-10 h-10' />
                            </div>
                            <div className='flex flex-col gap-y-2'>
                                <h3 className='text-lg font-bold text-[#2515B4]'>Overall Grade</h3>
                                <span className='text-4xl font-bold text-[#2515B4]'>{loading ? '…' : summary.overallGrade}</span>
                                <span className='text-sm font-medium text-[#2515B4]'>From published marks</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-6'>
                <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end'>
                    <div className='flex flex-col gap-y-2'>
                        <label htmlFor='exam-filter' className='text-base font-medium text-[#808080]'>Exams Filter</label>
                        <select
                            id='exam-filter'
                            value={examFilter}
                            onChange={(e) => setExamFilter(e.target.value)}
                            className='text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'
                        >
                            <option value=''>All</option>
                            {examNames.map((name) => (
                                <option key={name} value={name}>{name}</option>
                            ))}
                        </select>
                    </div>
                    <button
                        type='button'
                        onClick={() => setExamFilter('')}
                        className='bg-[#515DEF] text-white uppercase text-sm px-6 py-3 border border-[#515DEF] rounded-lg hover:opacity-90 transition-all duration-200 cursor-pointer'
                    >
                        Clear Filters
                    </button>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 mt-8'>
                <div className='flex justify-between items-center sm:flex-row flex-col gap-y-2 mb-4'>
                    <h2 className='text-xl font-medium text-black'>Exam Result List</h2>
                </div>
                <PageSizeSelect pagination={pagination} className='my-2' />
                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left rtl:text-right'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr className='rounded-lg'>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Exam Name</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Total Marks</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Obtained Marks</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Grade</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Percentage</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Result Status</th>
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Teacher Remarks</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={8} className='px-2 py-8 text-center text-[#667085]'>Loading published results…</td>
                                </tr>
                            ) : pagination.rows.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className='px-2 py-8 text-center text-[#667085]'>
                                        {emptyListMessage(allRows.length) === 'No records yet.'
                                            ? 'No approved exam results are available yet. Results appear after the Director publishes marks.'
                                            : emptyListMessage(allRows.length)}
                                    </td>
                                </tr>
                            ) : (
                                pagination.rows.map((row) => (
                                    <tr key={row.id} className='border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7] rounded-lg'>
                                        <td className='px-2 py-4 rounded-s-lg'>{row.examName}</td>
                                        <td className='px-2 py-4'>{row.subject}</td>
                                        <td className='px-2 py-4'>{row.totalMarks}</td>
                                        <td className='px-2 py-4'>{row.obtainedMarks}</td>
                                        <td className='px-2 py-4'>{row.grade}</td>
                                        <td className='px-2 py-4'>{row.percentage}</td>
                                        <td className='px-2 py-4'>
                                            <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${bagdeColor[row.resultStatus] || 'bg-[#EDEEF5] text-[#667085]'}`}>
                                                {row.resultStatus}
                                            </span>
                                        </td>
                                        <td className='px-2 py-4 rounded-e-lg'>{row.teacherRemarks}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <ListPagination pagination={pagination} />

            <div className='grid grid-cols-1 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 mt-6'>
                <div className='bg-white rounded-2xl shadow-md p-6'>
                    <h3 className='text-xl font-bold text-[#0C1E5B] mb-6'>Professional Summary</h3>
                    <div className='flex items-center gap-6 flex-wrap md:flex-nowrap'>
                        <div className='relative w-[180px] h-[180px] shrink-0 mx-auto md:mx-0'>
                            <ReactECharts
                                option={pieChartOption}
                                style={{ height: '180px', width: '180px' }}
                                opts={{ renderer: 'svg' }}
                            />
                            <div className='absolute inset-0 flex flex-col items-center justify-center pointer-events-none'>
                                <span className='text-sm text-[#808080]'>Average</span>
                                <span className='text-2xl font-bold text-[#0C1E5B]'>
                                    {summary.averageNumeric == null ? '—' : `${summary.averageNumeric} %`}
                                </span>
                            </div>
                        </div>
                        <div className='flex flex-col gap-4 flex-1 w-full'>
                            {performanceCategories.map((item) => (
                                <div key={item.label} className='flex items-center justify-between gap-4'>
                                    <div className='flex items-center gap-2 min-w-0'>
                                        <span className='w-2.5 h-2.5 rounded-full shrink-0' style={{ backgroundColor: item.color }} />
                                        <span className='text-sm font-medium text-[#0C1E5B] truncate'>
                                            {item.label} ({item.range})
                                        </span>
                                    </div>
                                    <span className='text-sm text-[#808080] whitespace-nowrap shrink-0'>
                                        {item.subjects} Subject{item.subjects !== 1 ? 's' : ''}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div
                    className='rounded-2xl shadow-md p-6 bg-cover bg-right bg-no-repeat min-h-[200px] flex items-center'
                    style={{ backgroundImage: `url(${resultImg})` }}
                >
                    <div className='flex items-center gap-4 max-w-[55%]'>
                        <Star className='w-14 h-14 md:w-16 md:h-16 text-[#0056D2] fill-[#0056D2] shrink-0' />
                        <div>
                            <h3 className='text-xl md:text-2xl lg:text-3xl font-bold text-[#0056D2] leading-tight'>
                                {summary.examAppeared > 0
                                    ? `Great Job, ${summary.encouragementName}!`
                                    : `Hello, ${summary.encouragementName}!`}
                            </h3>
                            <p className='text-sm md:text-base text-[#0C1E5B] mt-2 leading-relaxed'>
                                {summary.examAppeared > 0
                                    ? 'You are performing well. Keep up the good work and continue to achieve more!'
                                    : 'Your exam results will appear here once the Director approves submitted marks.'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className='bg-[#F1FCF2] rounded-2xl shadow-md border border-[#D1E7CC] p-4 mt-6'>
                <span className='text-base text-[#808080]'>
                    <strong className='text-[#0B6D2C]'>Note:</strong> For any queries regarding results, please contact your class teacher.
                </span>
            </div>
        </section>
    )
}

export default ResultDetails
