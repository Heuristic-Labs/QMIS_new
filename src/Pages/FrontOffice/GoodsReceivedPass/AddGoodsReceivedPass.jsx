import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import GoodsReceivedPassForm, {
    createInitialFormData,
    validateGoodsReceivedPassForm,
} from './Components/GoodsReceivedPassForm'
import { addGoodsReceivedPass } from './goodsReceivedPassData'

const AddGoodsReceivedPass = () => {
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
        const validationErrors = validateGoodsReceivedPassForm(formData)
        setErrors(validationErrors)
        if (Object.keys(validationErrors).length > 0) return

        setSaving(true)
        setSaveError('')
        try {
            await addGoodsReceivedPass({
                ...formData,
                createdBy: formData.createdBy || name || email || 'Front Office',
            })
            navigate('/front-office/goods-received-pass-list')
        } catch (err) {
            setSaveError(err?.message || 'Could not save goods received pass.')
            setSaving(false)
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4 mb-6'>
                <h2 className='text-xl font-semibold text-black'>Add Goods Received Pass</h2>
                <p className='text-sm text-[#667085] mt-1'>Create a new goods received note entry. Saves to the campus Front Office collection.</p>
            </div>

            <GoodsReceivedPassForm formData={formData} onChange={setFormData} errors={errors} />

            {saveError ? (
                <p role='alert' className='mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-4 py-2'>
                    {saveError}
                </p>
            ) : null}

            <div className='flex sm:justify-end justify-center gap-x-4 mt-6'>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/goods-received-pass-list')}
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
                    {saving ? 'Saving…' : 'Save Goods Received Pass'}
                </button>
            </div>
        </section>
    )
}

export default AddGoodsReceivedPass
