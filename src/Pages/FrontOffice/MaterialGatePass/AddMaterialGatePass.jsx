import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import MaterialGatePassForm, {
    createInitialFormData,
    validateMaterialGatePassForm,
} from './Components/MaterialGatePassForm'
import { addMaterialGatePass } from './materialGatePassData'

const AddMaterialGatePass = () => {
    const navigate = useNavigate()
    const { name, email } = useAuth()
    const [formData, setFormData] = useState(() => ({
        ...createInitialFormData(),
        createdBy: name || email || 'Front Office',
    }))
    const [errors, setErrors] = useState({})
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState('')

    const handleSubmit = async () => {
        if (saving) return
        const validationErrors = validateMaterialGatePassForm(formData)
        setErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) return

        setSaving(true)
        setSaveError('')
        try {
            await addMaterialGatePass({
                ...formData,
                createdBy: formData.createdBy || name || email || 'Front Office',
            })
            navigate('/front-office/material-gate-pass-list')
        } catch (err) {
            setSaveError(err?.message || 'Could not save material gate pass.')
            setSaving(false)
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4 mb-6'>
                <h2 className='text-xl font-semibold text-black'>Add Material Gate Pass</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    Create a new material gate pass. Saves to the campus Front Office collection.
                </p>
            </div>

            <MaterialGatePassForm formData={formData} onChange={setFormData} errors={errors} />

            {saveError ? (
                <p role='alert' className='mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-4 py-2'>
                    {saveError}
                </p>
            ) : null}

            <div className='flex sm:justify-end justify-center gap-x-4 mt-6'>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/material-gate-pass-list')}
                    className='bg-white text-[#515DEF] text-sm px-12 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white transition-all duration-200 cursor-pointer md:w-auto w-full'
                >
                    Discard Changes
                </button>
                <button
                    type='button'
                    onClick={handleSubmit}
                    disabled={saving}
                    className='bg-[#515DEF] text-white text-sm px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full disabled:opacity-60'
                >
                    {saving ? 'Saving…' : 'Save Gate Pass'}
                </button>
            </div>
        </section>
    )
}

export default AddMaterialGatePass
