import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import HomeFunForm from './Components/HomeFunForm'
import { addHomeFunItem, DEFAULT_ROUTE_BASE } from './homeFunData'

const AddHomeFun = ({ routeBase = DEFAULT_ROUTE_BASE }) => {
    const navigate = useNavigate()
    const [saving, setSaving] = useState(false)

    const handleSave = async (values) => {
        if (saving) return
        setSaving(true)
        try {
            await addHomeFunItem(values)
            toast.success('Assignment / homework saved.')
            navigate(routeBase)
        } catch (error) {
            toast.error(error?.message || 'Could not save assignment / homework.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black'>Assignment / Homework Information</h2>
                <HomeFunForm formId='home-fun-form' onSubmit={handleSave} />
            </div>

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
                    form='home-fun-form'
                    disabled={saving}
                    className='bg-[#515DEF] text-white text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full disabled:opacity-60'
                >
                    {saving ? 'Saving…' : 'Save Changes'}
                </button>
            </div>
        </section>
    )
}

export default AddHomeFun
