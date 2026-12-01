import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import TeacherAllocationForm from './Components/TeacherAllocationForm'
import {
    ROUTE_BASE,
    canSaveTeacherAllocations,
    createEmptyMappingRow,
    defaultAllocationForm,
    getAllocationByEmployeeId,
    getAllocationHydrateError,
    getAllocationHydrateStatus,
    getTeacherById,
    hydrateTeacherAllocationsFromApi,
    hydrateTeachersFromDirectory,
    isAllocationSaveInFlight,
    saveTeacherAllocation,
} from './teacherAllocationData'

const buildInitialValues = (employeeId) => {
    const existing = getAllocationByEmployeeId(employeeId)
    if (!existing || existing.status === 'Not Allocated') {
        return defaultAllocationForm()
    }

    return {
        status: existing.status === 'Not Allocated' ? 'Active' : existing.status,
        classTeacher: existing.classTeacher ?? defaultAllocationForm().classTeacher,
        teachingClasses: [...existing.teachingClasses],
        subjects: [...existing.subjects],
        mappings: existing.mappings.length ? existing.mappings : [createEmptyMappingRow()],
    }
}

const AllocateTeacher = () => {
    const { employeeId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const routeBase = location.pathname.startsWith('/admin') ? '/admin/academic/teacher-allocation' : ROUTE_BASE
    const [loadCounter, setLoadCounter] = useState(0)
    const [formResetKey, setFormResetKey] = useState(0)
    const [loadState, setLoadState] = useState({ key: '', hydrateOk: false, hydrateError: '' })
    const [validationErrors, setValidationErrors] = useState([])
    const [saving, setSaving] = useState(false)
    const continueAfterSave = useRef(false)

    const requestKey = `${employeeId}:${loadCounter}`

    useEffect(() => {
        let cancelled = false
        Promise.all([
            hydrateTeacherAllocationsFromApi({ force: true }),
            hydrateTeachersFromDirectory(),
        ]).then(([allocOk]) => {
            if (cancelled) return
            setLoadState({
                key: requestKey,
                hydrateOk: allocOk || getAllocationHydrateStatus() === 'ready' || getAllocationHydrateStatus() === 'idle',
                hydrateError: getAllocationHydrateError(),
            })
        })
        return () => {
            cancelled = true
        }
    }, [requestKey])

    const ready = loadState.key === requestKey
    const teacher = useMemo(() => (ready ? getTeacherById(employeeId) : null), [employeeId, ready])
    const initialValues = useMemo(
        () => (ready ? buildInitialValues(employeeId) : defaultAllocationForm()),
        [employeeId, ready],
    )

    if (!ready) {
        return (
            <section className='bg-white rounded-2xl shadow-md p-6'>
                <p className='text-sm text-[#667085]'>Loading teacher allocation…</p>
            </section>
        )
    }

    if (!teacher) {
        return <Navigate to={routeBase} replace />
    }

    const persist = async (values, redirectToList = true) => {
        if (!canSaveTeacherAllocations() && getAllocationHydrateStatus() !== 'idle') {
            const message = getAllocationHydrateError() || 'Allocations are not ready to save yet. Retry loading first.'
            setValidationErrors([message])
            toast.error(message)
            return false
        }
        if (isAllocationSaveInFlight() || saving) return false
        setSaving(true)
        try {
            const result = await saveTeacherAllocation(employeeId, values)
            if (!result.success) {
                setValidationErrors(result.errors || ['Save failed.'])
                toast.error((result.errors && result.errors[0]) || 'Could not save allocation.')
                return false
            }
            setValidationErrors([])
            toast.success('Teacher allocation saved.')
            if (redirectToList) navigate(routeBase)
            return true
        } finally {
            setSaving(false)
        }
    }

    const handleSubmit = (values) => {
        void persist({ ...values, status: values.status || 'Active' }, !continueAfterSave.current)
        continueAfterSave.current = false
    }

    const handleSaveContinue = () => {
        continueAfterSave.current = true
        document.getElementById('teacher-allocation-form')?.requestSubmit()
    }

    const handleReset = () => {
        setValidationErrors([])
        setFormResetKey((k) => k + 1)
    }

    const saveDisabled = saving || getAllocationHydrateStatus() === 'error'

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black'>Allocate Teacher</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    Assign class teacher role, teaching classes, and subjects for{' '}
                    <span className='font-medium text-[#1E1E1E]'>{teacher.name}</span>.
                </p>
                {!loadState.hydrateOk && loadState.hydrateError ? (
                    <div className='mt-3 text-sm text-[#B54708] bg-[#FFFAEB] border border-[#FEDF89] rounded-lg px-3 py-2 flex flex-wrap items-center gap-3'>
                        <span>{loadState.hydrateError}</span>
                        <button
                            type='button'
                            onClick={() => setLoadCounter((c) => c + 1)}
                            className='text-[#515DEF] underline cursor-pointer'
                        >
                            Retry
                        </button>
                    </div>
                ) : null}
                <div className='lg:mt-8 mt-4'>
                    <TeacherAllocationForm
                        key={`${requestKey}-${formResetKey}`}
                        teacher={teacher}
                        initialValues={initialValues}
                        onSubmit={handleSubmit}
                        validationErrors={validationErrors}
                        showDepartmentDesignation={false}
                        showStatus={false}
                    />
                </div>
            </div>

            <div className='flex flex-wrap sm:justify-end justify-center gap-3 mt-6'>
                <button
                    type='button'
                    onClick={() => navigate(routeBase)}
                    className='bg-white text-[#515DEF] text-sm px-8 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white transition-all duration-200 cursor-pointer'
                >
                    Cancel
                </button>
                <button
                    type='button'
                    onClick={handleReset}
                    className='bg-white text-[#515DEF] text-sm px-8 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white transition-all duration-200 cursor-pointer'
                >
                    Reset
                </button>
                <button
                    type='submit'
                    form='teacher-allocation-form'
                    disabled={saveDisabled}
                    className='bg-[#515DEF] text-white text-sm px-8 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer disabled:opacity-50'
                >
                    {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                    type='button'
                    onClick={handleSaveContinue}
                    disabled={saveDisabled}
                    className='bg-[#515DEF] text-white text-sm px-8 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer disabled:opacity-50'
                >
                    Save &amp; Continue
                </button>
            </div>
        </section>
    )
}

export default AllocateTeacher
