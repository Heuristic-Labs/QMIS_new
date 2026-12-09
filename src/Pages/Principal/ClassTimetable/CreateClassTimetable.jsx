import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import ClassTimelineEditor from './Components/ClassTimelineEditor'
import { useClassCatalogVersion } from '../../../Common/RBAC/useClassCatalogOptions'
import { useTeacherRoster } from '../TeacherAllocation/useTeacherRoster'
import {
    GRADES,
    TERMS,
    addClassTimetable,
    classRecordToForm,
    defaultClassTimetableForm,
    generateTimetableId,
    getClassTimetableById,
    getSectionOptions,
    getTimetableRoutes,
    hydrateClassTimetablesFromApi,
    loadAcademicYearOptions,
    updateClassTimetable,
} from './classTimetableData'
import { hydrateTeacherAllocationsFromApi } from '../TeacherAllocation/teacherAllocationData'

const inputClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'

const selectClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-white'

const CreateClassTimetable = () => {
    const navigate = useNavigate()
    const location = useLocation()
    const { id: editId } = useParams()
    const isEdit = Boolean(editId)
    const listPath = getTimetableRoutes(location.pathname).listPath
    const [saving, setSaving] = useState(false)
    const [loadingEdit, setLoadingEdit] = useState(isEdit)
    useClassCatalogVersion()
    useTeacherRoster()
    const [form, setForm] = useState(() => ({
        ...defaultClassTimetableForm(),
        timetableId: generateTimetableId(),
    }))
    const [errors, setErrors] = useState([])
    const [academicYears, setAcademicYears] = useState([])
    const [yearsLoading, setYearsLoading] = useState(true)

    useEffect(() => {
        hydrateTeacherAllocationsFromApi().catch(() => {})
    }, [])

    useEffect(() => {
        if (!isEdit) return undefined
        let cancelled = false
        setLoadingEdit(true)
        hydrateClassTimetablesFromApi({ force: true })
            .catch(() => {})
            .finally(() => {
                if (cancelled) return
                const record = getClassTimetableById(editId)
                if (!record) {
                    setErrors(['Class timetable not found.'])
                    setLoadingEdit(false)
                    return
                }
                setForm(classRecordToForm(record))
                setLoadingEdit(false)
            })
        return () => {
            cancelled = true
        }
    }, [editId, isEdit])

    useEffect(() => {
        let cancelled = false
        setYearsLoading(true)
        loadAcademicYearOptions()
            .then((rows) => {
                if (cancelled) return
                const list = Array.isArray(rows) ? rows : []
                setAcademicYears(list)
                setForm((current) => {
                    if (current.academicYear) return current
                    const currentYear = list.find((row) => row.isCurrent) || list[0]
                    return currentYear ? { ...current, academicYear: currentYear.name } : current
                })
            })
            .catch(() => {
                if (!cancelled) setAcademicYears([])
            })
            .finally(() => {
                if (!cancelled) setYearsLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const sectionOptions = useMemo(() => getSectionOptions(form.className), [form.className])

    const updateField = (key, value) => {
        setForm((current) => {
            const next = { ...current, [key]: value }
            if (key === 'className' || key === 'section') {
                next.timelines = (current.timelines || []).map((row) => ({
                    ...row,
                    teacher: '',
                    ...(key === 'className' ? { subject: '' } : {}),
                }))
            }
            if (key === 'className') {
                const allowed = getSectionOptions(value)
                if (!allowed.includes(current.section)) next.section = ''
            }
            return next
        })
    }

    const validate = () => {
        const nextErrors = []
        if (!form.className) nextErrors.push('Class is required.')
        if (!form.section) nextErrors.push('Section is required.')
        if (!form.academicYear) nextErrors.push('Academic year is required.')
        if (!form.timelines.some((row) => row.day && row.subject && row.startTime && row.endTime)) {
            nextErrors.push('Add at least one complete timeline row.')
        }
        setErrors(nextErrors)
        return nextErrors.length === 0
    }

    const handleSubmit = async () => {
        if (saving || !validate()) return
        setSaving(true)
        const result = isEdit
            ? await updateClassTimetable(editId, form)
            : await addClassTimetable(form)
        setSaving(false)
        if (!result.success) {
            setErrors(result.errors || ['Could not save the class timetable.'])
            return
        }
        navigate(listPath)
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4 space-y-8'>
                <div>
                    <h2 className='text-xl font-semibold text-black'>
                        {isEdit ? 'Edit Class Timetable' : 'Create Class Timetable'}
                    </h2>
                    <p className='text-sm text-[#667085] mt-1'>
                        Enter timetable details once, then add multiple period timelines using Add More.
                        {isEdit ? ' Saving resubmits the timetable for approval.' : ''}
                    </p>
                </div>

                {loadingEdit ? (
                    <p className='text-sm text-[#667085]'>Loading timetable…</p>
                ) : null}

                {errors.length > 0 && (
                    <div className='rounded-lg border border-red-200 bg-red-50 p-4'>
                        <ul className='list-disc pl-5 text-sm text-red-600 space-y-1'>
                            {errors.map((error) => (
                                <li key={error}>{error}</li>
                            ))}
                        </ul>
                    </div>
                )}

                <div>
                    <h3 className='text-lg font-semibold text-black mb-4'>Timetable Information</h3>
                    <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6'>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='timetable-id' className='text-base font-medium text-[#1E1E1E]'>Timetable ID:</label>
                            <input type='text' id='timetable-id' value={form.timetableId} readOnly className={inputClass} />
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='class' className='text-base font-medium text-[#1E1E1E]'>Class:</label>
                            <select id='class' value={form.className} onChange={(e) => updateField('className', e.target.value)} className={selectClass}>
                                <option value=''>Select class</option>
                                {GRADES.map((grade) => (
                                    <option key={grade} value={grade}>{grade}</option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='section' className='text-base font-medium text-[#1E1E1E]'>Section:</label>
                            <select id='section' value={form.section} onChange={(e) => updateField('section', e.target.value)} className={selectClass} disabled={!form.className}>
                                <option value=''>{form.className ? 'Select section' : 'Select class first'}</option>
                                {sectionOptions.map((section) => (
                                    <option key={section} value={section}>{section}</option>
                                ))}
                            </select>
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='academic-year' className='text-base font-medium text-[#1E1E1E]'>Academic Year:</label>
                            <select
                                id='academic-year'
                                value={form.academicYear}
                                onChange={(e) => updateField('academicYear', e.target.value)}
                                className={selectClass}
                                disabled={yearsLoading && academicYears.length === 0}
                            >
                                <option value=''>
                                    {yearsLoading ? 'Loading academic years…' : 'Select academic year'}
                                </option>
                                {academicYears.map((year) => (
                                    <option key={year.id || year.name} value={year.name}>
                                        {year.name}{year.isCurrent ? ' (Current)' : ''}
                                    </option>
                                ))}
                            </select>
                            {!yearsLoading && academicYears.length === 0 ? (
                                <p className='text-xs text-amber-700'>
                                    No academic years found. Add them under Admin → Academic Years.
                                </p>
                            ) : null}
                        </div>
                        <div className='flex flex-col gap-y-2'>
                            <label htmlFor='term' className='text-base font-medium text-[#1E1E1E]'>Term:</label>
                            <select id='term' value={form.term} onChange={(e) => updateField('term', e.target.value)} className={selectClass}>
                                <option value=''>Select term</option>
                                {TERMS.map((term) => (
                                    <option key={term} value={term}>{term}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <ClassTimelineEditor
                    timelines={form.timelines}
                    onChange={(timelines) => updateField('timelines', timelines)}
                    selectedClass={form.className}
                    selectedSection={form.section}
                />
            </div>

            <div className='flex sm:justify-end justify-center gap-x-4 mt-6'>
                <button
                    type='button'
                    onClick={() => navigate(listPath)}
                    className='bg-white text-[#515DEF] text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white transition-all duration-200 cursor-pointer md:w-auto w-full'
                >
                    Discard Changes
                </button>
                <button
                    type='button'
                    onClick={handleSubmit}
                    disabled={saving || loadingEdit}
                    className='bg-[#515DEF] text-white text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full disabled:opacity-60'
                >
                    {saving ? 'Saving…' : isEdit ? 'Resubmit for Approval' : 'Submit for Approval'}
                </button>
            </div>
        </section>
    )
}

export default CreateClassTimetable
