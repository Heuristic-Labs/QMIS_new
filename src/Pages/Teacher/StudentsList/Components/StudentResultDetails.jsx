import React, { useEffect, useState } from 'react'
import { BookOpenCheck } from 'lucide-react'
import { canUseResultsApi, getStudentResultsApi } from '../../../../services/resultsApi'

const StudentResultDetails = ({ studentId }) => {
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!studentId || !canUseResultsApi()) {
            setRows([])
            return undefined
        }
        let cancelled = false
        setLoading(true)
        setError('')
        getStudentResultsApi(studentId)
            .then((data) => {
                if (cancelled) return
                const list = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.results)
                      ? data.results
                      : Array.isArray(data?.exams)
                        ? data.exams
                        : []
                setRows(list)
            })
            .catch((err) => {
                if (!cancelled) {
                    setRows([])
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

    return (
        <div className='bg-white rounded-2xl shadow-md p-4'>
            <div className='flex items-center gap-2 mb-3'>
                <BookOpenCheck className='text-[#515DEF]' size={18} />
                <h3 className='text-sm font-bold text-slate-800 uppercase tracking-wide'>Published results</h3>
            </div>
            {loading ? (
                <p className='text-sm text-slate-500'>Loading results…</p>
            ) : error ? (
                <p className='text-sm text-amber-700'>{error}</p>
            ) : rows.length === 0 ? (
                <p className='text-sm text-slate-500'>No published exam results for this student yet.</p>
            ) : (
                <div className='overflow-x-auto border border-slate-200 rounded-xl'>
                    <table className='w-full text-left text-sm'>
                        <thead className='bg-slate-50 text-xs font-semibold text-slate-600 border-b'>
                            <tr>
                                <th className='px-3 py-2'>Exam / Term</th>
                                <th className='px-3 py-2'>Subject</th>
                                <th className='px-3 py-2'>Marks</th>
                                <th className='px-3 py-2'>Grade</th>
                            </tr>
                        </thead>
                        <tbody className='divide-y divide-slate-100'>
                            {rows.map((row, idx) => (
                                <tr key={row.id || `${row.examName || row.term || 'r'}-${idx}`}>
                                    <td className='px-3 py-2'>{row.examName || row.term || row.examType || '—'}</td>
                                    <td className='px-3 py-2'>{row.subject || row.subjectName || '—'}</td>
                                    <td className='px-3 py-2'>
                                        {row.marks != null
                                            ? `${row.marks}${row.maxMarks != null ? ` / ${row.maxMarks}` : ''}`
                                            : row.total != null
                                              ? String(row.total)
                                              : '—'}
                                    </td>
                                    <td className='px-3 py-2 font-medium'>{row.grade || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

export default StudentResultDetails
