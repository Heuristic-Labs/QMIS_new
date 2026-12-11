import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { frontOfficeApiOn } from '../frontOfficeStore'
import MaterialGatePassForm, {
    recordToFormData,
    validateMaterialGatePassForm,
} from './Components/MaterialGatePassForm'
import {
    getMaterialGatePassById,
    hydrateMaterialGatePassesFromApi,
    updateMaterialGatePass,
} from './materialGatePassData'

const EditMaterialGatePass = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const api = frontOfficeApiOn()
    const [existingRecord, setExistingRecord] = useState(() => (api ? null : getMaterialGatePassById(id)))
    const [formData, setFormData] = useState(() => {
        const record = api ? null : getMaterialGatePassById(id)
        return record ? recordToFormData(record) : null
    })
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(() => api)
    const [saving, setSaving] = useState(false)
    const [saveError, setSaveError] = useState('')

    useEffect(() => {
        if (!api) return undefined
        let cancelled = false
        hydrateMaterialGatePassesFromApi()
            .then(() => {
                if (cancelled) return
                const record = getMaterialGatePassById(id)
                setExistingRecord(record)
                setFormData(record ? recordToFormData(record) : null)
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [api, id])

    if (loading) {
        return (
            <section>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Loading material gate pass…
                </div>
            </section>
        )
    }

    if (!existingRecord || !formData) {
        return (
            <section>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Material gate pass not found.
                </div>
            </section>
        )
    }

    const handleSubmit = async () => {
        if (saving) return
        const validationErrors = validateMaterialGatePassForm(formData)
        setErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) return

        setSaving(true)
        setSaveError('')
        try {
            await updateMaterialGatePass(id, formData)
            navigate('/front-office/material-gate-pass-list')
        } catch (err) {
            setSaveError(err?.message || 'Could not update material gate pass.')
            setSaving(false)
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4 mb-6'>
                <h2 className='text-xl font-semibold text-black'>Edit Material Gate Pass</h2>
                <p className='text-sm text-[#667085] mt-1'>M.G.P. No. {existingRecord.mgpNo}</p>
            </div>

            <MaterialGatePassForm formData={formData} onChange={setFormData} errors={errors} isEdit />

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
                    {saving ? 'Updating…' : 'Update Gate Pass'}
                </button>
            </div>
        </section>
    )
}

export default EditMaterialGatePass
