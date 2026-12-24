import React, { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import mo_user from '../../../assets/images/no-profile.png'
import pdf_icon from '../../../assets/images/pdf-icon.png'
import {
    classSectionOf,
    homeworkTitleOf,
    hydrateDirectorLmsFromApi,
    studentHomeworkRows,
    teacherNameOf,
} from './directorLmsData'

const DocumentIcon = () => (
    <img src={pdf_icon} alt="" className="w-6 h-6 shrink-0" />
)

const ViewStudentLMS = () => {
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const assignmentId = params.get('id') || ''
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [assignment, setAssignment] = useState(null)
    const [rows, setRows] = useState([])

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                const data = await hydrateDirectorLmsFromApi()
                if (cancelled) return
                const match = (data.assignments || []).find((item) => String(item.assignmentId || item.id) === String(assignmentId))
                setAssignment(match || null)
                setRows(studentHomeworkRows(match ? [match] : [], data.submissions))
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Home Fun homework could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        return () => { cancelled = true }
    }, [assignmentId])

    const heading = useMemo(() => {
        if (!assignment) return null
        const submitted = rows.filter((row) => row.studentId && row.studentId !== '—')
        if (submitted.length === 1) {
            return {
                studentName: submitted[0].studentName,
                studentId: submitted[0].studentId,
                classLabel: `${submitted[0].className} · ${submitted[0].section}`,
            }
        }
        return {
            studentName: homeworkTitleOf(assignment),
            studentId: assignment.assignmentId || assignment.id,
            classLabel: classSectionOf(assignment),
        }
    }, [assignment, rows])

    return (
        <section className='space-y-6'>
            <div className='flex flex-wrap items-center gap-3'>
                <button
                    type='button'
                    onClick={() => navigate('/director/lms/student-lms')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
            </div>

            {loading ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-sm text-[#667085]'>Loading Home Fun homework…</div>
            ) : error || !assignment ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-sm text-[#667085]'>
                    {error || 'This homework record was not found in the campus Home Fun list.'}
                </div>
            ) : (
                <>
                    <div className='bg-white rounded-2xl shadow-md p-4'>
                        <div className='flex flex-col sm:flex-row sm:items-center gap-4'>
                            <img
                                src={mo_user}
                                alt=""
                                className='w-20 h-20 rounded-full object-cover ring-2 ring-indigo-100'
                            />
                            <div>
                                <h1 className='text-2xl font-semibold text-black'>{heading.studentName}</h1>
                                <p className='text-sm text-[#667085] mt-1'>
                                    <span className='font-medium text-[#1E1E1E]'>Student ID: {heading.studentId}</span>
                                    {' · '}
                                    <span className='text-[#808080]'>{heading.classLabel}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className='bg-white rounded-2xl shadow-md p-4'>
                        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6 pb-4 border-b border-[#EEF0F6]'>
                            <h2 className='text-xl font-semibold text-[#0C1E5B]'>{assignment.subject || 'Home Fun'}</h2>
                            <p className='text-sm text-[#808080]'>
                                Subject Teacher: <span className='font-medium text-[#1E1E1E]'>{teacherNameOf(assignment)}</span>
                            </p>
                        </div>

                        <div className="relative overflow-x-auto">
                            <table className="w-full text-sm text-left rtl:text-right">
                                <thead className="text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg">
                                    <tr>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg">Homework Title</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Student</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Given Date</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Uploaded Date</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg">Uploaded Documents</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]"
                                        >
                                            <td className="px-2 py-4 font-medium text-[#1E1E1E] rounded-s-lg">{item.homeworkTitle}</td>
                                            <td className="px-2 py-4">{item.studentName}</td>
                                            <td className="px-2 py-4">{item.givenDate}</td>
                                            <td className="px-2 py-4">{item.uploadedDate}</td>
                                            <td className="px-2 py-4 rounded-e-lg">
                                                {item.fileName ? (
                                                    <div className='flex items-center gap-2 min-w-0'>
                                                        <DocumentIcon />
                                                        <span className='text-sm font-normal text-[#515DEF] truncate'>{item.fileName}</span>
                                                    </div>
                                                ) : (
                                                    <span className='text-sm text-[#808080]'>Not uploaded yet</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </section>
    )
}

export default ViewStudentLMS
