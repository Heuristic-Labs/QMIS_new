import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import SyllabusForm from './Components/SyllabusForm'
import { addSyllabus, syllabusRouteBaseFromPath } from './syllabusData'

const AddSyllabus = () => {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const { name, email } = useAuth()
    const routeBase = syllabusRouteBaseFromPath(pathname)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const handleSave = async (values) => {
        if (saving) return
        setSaving(true)
        setError('')
        try {
            await addSyllabus(values, { createdBy: name || email || '' })
            navigate(routeBase)
        } catch (err) {
            setError(err?.message || 'Could not save syllabus. Please try again.')
            setSaving(false)
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black'>Syllabus Information</h2>
                <SyllabusForm formId='syllabus-form' onSubmit={handleSave} />
            </div>

            {error ? (
                <p role='alert' className='mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-4 py-2'>
                    {error}
                </p>
            ) : null}

            <div className='flex sm:justify-end justify-center gap-x-4 mt-6'>
                <button
                    type='button'
                    onClick={() => navigate(routeBase)}
                    className='bg-white text-[#515DEF] text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white hover:border-[#515DEF] transition-all duration-200 cursor-pointer md:w-auto w-full'
                >
                    Discard Changes
                </button>
                <button
                    type='submit'
                    form='syllabus-form'
                    disabled={saving}
                    className='bg-[#515DEF] text-white text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full disabled:opacity-60'
                >
                    {saving ? 'Saving…' : 'Save Changes'}
                </button>
            </div>
        </section>
    )
}

export default AddSyllabus
