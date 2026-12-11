import React from 'react'
import { CLASSES, COMPLETION_STATUSES, SECTIONS, SUBJECTS } from '../syllabusData'

const inputClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'

const selectClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white'

const textareaClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full min-h-[100px] resize-y'

const toInputDate = (value) => {
    const raw = String(value || '').trim()
    if (!raw || raw === '—') return ''
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
    const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(raw)
    if (!match) return ''
    return `${match[3]}-${match[2]}-${match[1]}`
}

const fromInputDate = (value) => {
    const raw = String(value || '').trim()
    if (!raw) return '—'
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw)
    if (!match) return raw
    return `${match[3]}-${match[2]}-${match[1]}`
}

const SyllabusForm = ({ record, onSubmit, formId = 'syllabus-form', readOnly = false }) => {
    const handleSubmit = (event) => {
        event.preventDefault()
        if (readOnly) return
        const form = event.currentTarget
        const formData = new FormData(form)
        onSubmit({
            chapterName: String(formData.get('chapterName') || '').trim(),
            syllabusDescription: String(formData.get('syllabusDescription') || '').trim(),
            subject: String(formData.get('subject') || '').trim(),
            className: String(formData.get('className') || '').trim(),
            section: String(formData.get('section') || '').trim(),
            targetCompletionDate: fromInputDate(formData.get('targetCompletionDate')),
            completionStatus: String(formData.get('completionStatus') || 'Pending').trim() || 'Pending',
        })
    }

    return (
        <form id={formId} onSubmit={handleSubmit}>
            <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:mt-8 mt-2'>
                <div className='flex flex-col gap-y-2 sm:col-span-2 lg:col-span-3'>
                    <label htmlFor='chapterName' className='text-base font-medium text-[#1E1E1E]'>Chapter Name:</label>
                    <input
                        type='text'
                        id='chapterName'
                        name='chapterName'
                        required
                        readOnly={readOnly}
                        defaultValue={record?.chapterName ?? ''}
                        placeholder='e.g. Real Numbers'
                        className={inputClass}
                    />
                </div>
                <div className='flex flex-col gap-y-2 sm:col-span-2 lg:col-span-3'>
                    <label htmlFor='syllabusDescription' className='text-base font-medium text-[#1E1E1E]'>Syllabus Description:</label>
                    <textarea
                        id='syllabusDescription'
                        name='syllabusDescription'
                        required
                        readOnly={readOnly}
                        defaultValue={record?.syllabusDescription ?? ''}
                        placeholder='Topics and outcomes covered in this chapter…'
                        className={textareaClass}
                    />
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='subject' className='text-base font-medium text-[#1E1E1E]'>Subject:</label>
                    <select
                        id='subject'
                        name='subject'
                        required
                        disabled={readOnly}
                        defaultValue={record?.subject ?? ''}
                        className={selectClass}
                    >
                        <option value=''>--Select--</option>
                        {SUBJECTS.map((subject) => (
                            <option key={subject} value={subject}>{subject}</option>
                        ))}
                    </select>
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='className' className='text-base font-medium text-[#1E1E1E]'>Class:</label>
                    <select
                        id='className'
                        name='className'
                        required
                        disabled={readOnly}
                        defaultValue={record?.className ?? ''}
                        className={selectClass}
                    >
                        <option value=''>--Select--</option>
                        {CLASSES.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='section' className='text-base font-medium text-[#1E1E1E]'>Section:</label>
                    <select
                        id='section'
                        name='section'
                        required
                        disabled={readOnly}
                        defaultValue={record?.section ?? ''}
                        className={selectClass}
                    >
                        <option value=''>--Select--</option>
                        {SECTIONS.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='targetCompletionDate' className='text-base font-medium text-[#1E1E1E]'>Target Completion Date:</label>
                    <input
                        type='date'
                        id='targetCompletionDate'
                        name='targetCompletionDate'
                        required
                        readOnly={readOnly}
                        defaultValue={toInputDate(record?.targetCompletionDate)}
                        className={inputClass}
                    />
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='completionStatus' className='text-base font-medium text-[#1E1E1E]'>Completion Status:</label>
                    <select
                        id='completionStatus'
                        name='completionStatus'
                        disabled={readOnly}
                        defaultValue={record?.completionStatus ?? 'Pending'}
                        className={selectClass}
                    >
                        {COMPLETION_STATUSES.map((status) => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                </div>
            </div>
        </form>
    )
}

export default SyllabusForm
