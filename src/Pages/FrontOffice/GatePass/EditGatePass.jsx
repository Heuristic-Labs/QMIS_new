import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../../../context/AuthContext'
import { frontOfficeApiOn } from '../frontOfficeStore'
import StudentGatePassForm from './Components/StudentGatePassForm'
import {
    getStudentGatePassById,
    hydrateStudentGatePassesFromApi,
    toGatePassFormState,
    updateStudentGatePass,
    validateStudentGatePassForm,
} from './gatePassData'

const EditGatePass = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { name, email, role } = useAuth()
    const api = frontOfficeApiOn()
    const [formData, setFormData] = useState(null)
    const [errors, setErrors] = useState({})
    const [notFound, setNotFound] = useState(false)
    const [loading, setLoading] = useState(() => api)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let cancelled = false
        const load = async () => {
            if (api) {
                try {
                    await hydrateStudentGatePassesFromApi()
                } catch {
                    /* list may stay empty */
                }
            }
            if (cancelled) return
            const record = getStudentGatePassById(id)
            if (!record) {
                setNotFound(true)
                setLoading(false)
                return
            }
            setNotFound(false)
            setFormData(toGatePassFormState(record))
            setLoading(false)
        }
        load()
        return () => {
            cancelled = true
        }
    }, [api, id])

    const handleSave = async () => {
        if (saving || !formData) return
        const validationErrors = validateStudentGatePassForm(formData)
        setErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) return

        setSaving(true)
        const result = await updateStudentGatePass(id, formData, {
            requesterName: name || email || 'Front Office',
            requesterRole: role || 'prm',
        })
        setSaving(false)
        if (!result.success) {
            toast.error(result.message)
            return
        }

        toast.success('Student gate pass updated successfully.')
        navigate('/front-office/gate-pass-list')
    }

    if (loading) {
        return (
            <section className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                Loading gate pass…
            </section>
        )
    }

    if (notFound) {
        return (
            <section className='bg-white rounded-2xl shadow-md p-8 text-center'>
                <h2 className='text-xl font-semibold text-[#0C1E5B]'>Gate pass not found</h2>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/gate-pass-list')}
                    className='mt-4 text-[#515DEF] hover:underline cursor-pointer'
                >
                    Back to list
                </button>
            </section>
        )
    }

    if (!formData) return null

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black'>Edit Student Gate Pass</h2>
                <p className='text-sm text-[#667085] mt-1'>Updates the campus Front Office student-gate-passes record.</p>
            </div>
            <div className='bg-white rounded-2xl shadow-md p-6'>
                <StudentGatePassForm formData={formData} onChange={setFormData} errors={errors} />
                <div className='mt-6 flex justify-end gap-3'>
                    <button
                        type='button'
                        onClick={() => navigate('/front-office/gate-pass-list')}
                        className='rounded-md border border-[#515DEF] px-6 py-2 text-sm text-[#515DEF] cursor-pointer'
                    >
                        Discard
                    </button>
                    <button
                        type='button'
                        onClick={handleSave}
                        disabled={saving}
                        className='rounded-md bg-[#515DEF] px-6 py-2 text-sm text-white cursor-pointer disabled:opacity-60'
                    >
                        {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </section>
    )
}

export default EditGatePass
