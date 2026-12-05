import React, { useEffect, useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { TEACHER_ALLOCATIONS_UPDATED_EVENT } from '../../TeacherAllocation/teacherAllocationData'
import {
    DAYS,
    SUBJECTS,
    createTimelineRow,
    getTeachersForClassSubject,
} from '../classTimetableData'

const selectClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white'

const inputClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'

/**
 * @param {object} props
 * @param {string} [props.selectedClass] Grade/class from the form above (e.g. Grade 6)
 * @param {string} [props.selectedSection] Section from the form above (e.g. D)
 */
const ClassTimelineEditor = ({
    timelines,
    onChange,
    readOnly = false,
    selectedClass = '',
    selectedSection = '',
    /** @deprecated use selectedClass — kept so older callers still filter */
    className: legacyClassName = '',
    section: legacySection = '',
}) => {
    const gradeName = selectedClass || legacyClassName || ''
    const sectionName = selectedSection || legacySection || ''
    const [allocTick, setAllocTick] = useState(0)

    useEffect(() => {
        const bump = () => setAllocTick((n) => n + 1)
        window.addEventListener(TEACHER_ALLOCATIONS_UPDATED_EVENT, bump)
        return () => window.removeEventListener(TEACHER_ALLOCATIONS_UPDATED_EVENT, bump)
    }, [])

    // Subject list = campus subject masters (all subjects). Do NOT filter by class-teacher /
    // Teacher Allocation — that only drives the Teacher column after a subject is chosen.
    const subjectOptions = useMemo(() => [...SUBJECTS], [allocTick])

    const updateRow = (index, key, value) => {
        onChange(
            timelines.map((row, rowIndex) => {
                if (rowIndex !== index) return row
                const next = { ...row, [key]: value }
                if (key === 'subject') {
                    const teachers = getTeachersForClassSubject(gradeName, sectionName, value)
                    if (next.teacher && teachers.length && !teachers.includes(next.teacher)) {
                        next.teacher = teachers.length === 1 ? teachers[0] : ''
                    } else if (!next.teacher && teachers.length === 1) {
                        next.teacher = teachers[0]
                    } else if (next.teacher && !teachers.length) {
                        next.teacher = ''
                    }
                }
                return next
            }),
        )
    }

    const addRow = () => onChange([...timelines, createTimelineRow()])

    const removeRow = (index) => {
        if (timelines.length === 1) return
        onChange(timelines.filter((_, rowIndex) => rowIndex !== index))
    }

    return (
        <div>
            <div className='flex justify-between items-center mb-4'>
                <div>
                    <h3 className='text-lg font-semibold text-black'>Timetable Timelines</h3>
                    {gradeName ? (
                        <p className='text-xs text-[#667085] mt-0.5'>
                            Subject lists all campus subjects. Teacher then shows only staff allocated to that
                            subject for {gradeName}{sectionName ? `-${sectionName}` : ''}.
                        </p>
                    ) : (
                        <p className='text-xs text-amber-700 mt-0.5'>
                            Select class and section above so the Teacher column can filter by allocation.
                        </p>
                    )}
                </div>
                {!readOnly && (
                    <button
                        type='button'
                        onClick={addRow}
                        className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-3 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                    >
                        <Plus size={16} />
                        Add More
                    </button>
                )}
            </div>

            <div className='overflow-x-auto'>
                <table className='w-full text-sm text-left'>
                    <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                        <tr>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-s-lg'>Period</th>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Day</th>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Subject</th>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Teacher</th>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>Start Time</th>
                            <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>End Time</th>
                            {!readOnly && (
                                <th className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase rounded-e-lg'>Action</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {timelines.map((row, index) => {
                            // Never fall back to the full campus teacher list.
                            const teacherList = row.subject
                                ? getTeachersForClassSubject(gradeName, sectionName, row.subject)
                                : []

                            return (
                                <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.periodNumber || '—'
                                        ) : (
                                            <input
                                                type='number'
                                                min='1'
                                                value={row.periodNumber}
                                                onChange={(e) => updateRow(index, 'periodNumber', e.target.value)}
                                                className={inputClass}
                                                placeholder='1'
                                            />
                                        )}
                                    </td>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.day || '—'
                                        ) : (
                                            <select
                                                value={row.day}
                                                onChange={(e) => updateRow(index, 'day', e.target.value)}
                                                className={selectClass}
                                            >
                                                <option value=''>Select day</option>
                                                {DAYS.map((day) => (
                                                    <option key={day} value={day}>{day}</option>
                                                ))}
                                            </select>
                                        )}
                                    </td>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.subject || '—'
                                        ) : (
                                            <select
                                                value={row.subject}
                                                onChange={(e) => updateRow(index, 'subject', e.target.value)}
                                                className={selectClass}
                                            >
                                                <option value=''>Select subject</option>
                                                {subjectOptions.map((subject) => (
                                                    <option key={subject} value={subject}>{subject}</option>
                                                ))}
                                            </select>
                                        )}
                                    </td>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.teacher || '—'
                                        ) : (
                                            <select
                                                value={row.teacher}
                                                onChange={(e) => updateRow(index, 'teacher', e.target.value)}
                                                className={selectClass}
                                                disabled={!row.subject || !gradeName}
                                            >
                                                <option value=''>
                                                    {!gradeName
                                                        ? 'Select class above first'
                                                        : !row.subject
                                                            ? 'Select subject first'
                                                            : teacherList.length
                                                                ? 'Select teacher'
                                                                : 'No teacher allocated for this subject'}
                                                </option>
                                                {teacherList.map((teacher) => (
                                                    <option key={teacher} value={teacher}>{teacher}</option>
                                                ))}
                                                {row.teacher && !teacherList.includes(row.teacher) ? (
                                                    <option value={row.teacher}>{row.teacher} (not in allocation)</option>
                                                ) : null}
                                            </select>
                                        )}
                                    </td>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.startTime || '—'
                                        ) : (
                                            <input
                                                type='time'
                                                value={row.startTime}
                                                onChange={(e) => updateRow(index, 'startTime', e.target.value)}
                                                className={inputClass}
                                            />
                                        )}
                                    </td>
                                    <td className='px-2 py-3'>
                                        {readOnly ? (
                                            row.endTime || '—'
                                        ) : (
                                            <input
                                                type='time'
                                                value={row.endTime}
                                                onChange={(e) => updateRow(index, 'endTime', e.target.value)}
                                                className={inputClass}
                                            />
                                        )}
                                    </td>
                                    {!readOnly && (
                                        <td className='px-2 py-3'>
                                            <button
                                                type='button'
                                                onClick={() => removeRow(index)}
                                                disabled={timelines.length === 1}
                                                className='inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed'
                                            >
                                                <Trash2 size={14} />
                                                Remove
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            )
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

export default ClassTimelineEditor
