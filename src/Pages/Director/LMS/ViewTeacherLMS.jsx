import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import mo_user from '../../../assets/images/no-profile.png'
import {
    classSectionOf,
    hydrateDirectorLmsFromApi,
    teacherHomeworkRows,
    teacherNameOf,
} from './directorLmsData'

const taskTypeBadge = {
    Homework: 'bg-[#2196F333] text-[#2196F3]',
    Assignment: 'bg-[#FF980033] text-[#FF9800]',
}

const ViewTeacherLMS = () => {
    const navigate = useNavigate()
    const [params] = useSearchParams()
    const assignmentId = params.get('id') || ''
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [row, setRow] = useState(null)

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            setLoading(true)
            setError('')
            try {
                const data = await hydrateDirectorLmsFromApi()
                if (cancelled) return
                const rows = teacherHomeworkRows(data.assignments, data.submissions)
                setRow(rows.find((item) => String(item.assignmentId) === String(assignmentId)) || null)
            } catch (err) {
                if (!cancelled) setError(err?.message || 'Teacher Home Fun could not be loaded.')
            } finally {
                if (!cancelled) setLoading(false)
            }
        }
        load()
        return () => { cancelled = true }
    }, [assignmentId])

    return (
        <section className='space-y-6'>
            <div className='flex flex-wrap items-center gap-3'>
                <button
                    type='button'
                    onClick={() => navigate('/director/lms/teacher-lms')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
            </div>

            {loading ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-sm text-[#667085]'>Loading teacher Home Fun…</div>
            ) : error || !row ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-sm text-[#667085]'>
                    {error || 'This Home Fun record was not found in the campus list.'}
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
                                <h1 className='text-2xl font-semibold text-black'>{teacherNameOf(row)}</h1>
                                <p className='text-sm text-[#667085] mt-1'>
                                    <span className='font-medium text-[#1E1E1E]'>Staff ID: {row.teacherId}</span>
                                    {' · '}
                                    <span className='text-[#808080]'>Subject: {row.subject}</span>
                                </p>
                                <p className='text-sm text-[#808080] mt-1'>Assigned Classes: {classSectionOf(row)}</p>
                            </div>
                        </div>
                    </div>

                    <div className='bg-white rounded-2xl shadow-md p-4'>
                        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6 pb-4 border-b border-[#EEF0F6]'>
                            <h2 className='text-xl font-semibold text-[#0C1E5B]'>
                                {row.className} · {row.section}
                            </h2>
                            <p className='text-sm text-[#808080]'>
                                Submissions: <span className='font-medium text-[#1E1E1E]'>{row.submissions}</span>
                            </p>
                        </div>

                        <div className="relative overflow-x-auto">
                            <table className="w-full text-sm text-left rtl:text-right">
                                <thead className="text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg">
                                    <tr>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg">Task Type</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Subject</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Homework / Assignment Name</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Assigned Date</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Due Date</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Reviewed Date</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase">Submissions</th>
                                        <th className="px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg">Remarks</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr className="border-b text-[#667085] border-[#f2f4f7] hover:bg-[#f2f4f7]">
                                        <td className="px-2 py-4 rounded-s-lg">
                                            <span className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${taskTypeBadge[row.taskType] || taskTypeBadge.Assignment}`}>
                                                {row.taskType}
                                            </span>
                                        </td>
                                        <td className="px-2 py-4">{row.subject}</td>
                                        <td className="px-2 py-4 font-medium text-[#1E1E1E]">{row.homeworkName}</td>
                                        <td className="px-2 py-4">{row.assignedDate}</td>
                                        <td className="px-2 py-4">{row.dueDate}</td>
                                        <td className="px-2 py-4">{row.reviewedDate}</td>
                                        <td className="px-2 py-4">{row.submissions}</td>
                                        <td className="px-2 py-4 rounded-e-lg">{row.remarks}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </section>
    )
}

export default ViewTeacherLMS
