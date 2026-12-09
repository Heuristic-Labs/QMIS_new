import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import mo_user from '../../../assets/images/no-profile.png'
import { IntegrationNotice } from '../../../Common/ui'
import { isApiStudentsEnabled } from '../../../services/apiClient'
import { getStudentApi, mapStudentDetailFromApi } from '../../../services/studentsApi'
import { getParentById, mapStudentDetailToParentDetail } from './parentDatabaseData'

const Section = ({ title, children }) => (
    <div className='bg-white rounded-2xl shadow-md p-4'>
        <h2 className='text-xl font-semibold text-black mb-6'>{title}</h2>
        {children}
    </div>
)

const Field = ({ label, value }) => (
    <div className='flex flex-col gap-y-1'>
        <span className='text-base font-medium text-[#808080]'>{label}</span>
        <span className='text-sm text-[#1E1E1E] whitespace-pre-wrap wrap-break-word'>{value || '—'}</span>
    </div>
)

const ViewParent = () => {
    const navigate = useNavigate()
    const { id } = useParams()
    const apiMode = isApiStudentsEnabled()
    const [parent, setParent] = useState(() => getParentById(id))
    const [loading, setLoading] = useState(apiMode)
    const [error, setError] = useState('')
    const [source, setSource] = useState(apiMode ? 'loading' : 'offline')
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        if (!id) {
            setParent(null)
            setLoading(false)
            return undefined
        }
        if (!apiMode) {
            setParent(getParentById(id))
            setSource('offline')
            setLoading(false)
            return undefined
        }
        setLoading(true)
        setError('')
        setSource('loading')
        getStudentApi(id)
            .then((row) => {
                if (cancelled) return
                const detail = mapStudentDetailToParentDetail(mapStudentDetailFromApi(row) || row)
                setParent(detail)
                setSource('live')
            })
            .catch((err) => {
                if (cancelled) return
                setError(err?.message || 'Could not load parent detail.')
                setParent(getParentById(id))
                setSource('cached')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, id, reloadKey])

    if (loading) {
        return (
            <section className='space-y-6'>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/parent-management')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
                <div className='bg-white rounded-2xl shadow-md p-6 text-[#667085]'>Loading parent…</div>
            </section>
        )
    }

    if (!parent) {
        return (
            <section className='space-y-6'>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/parent-management')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
                <IntegrationNotice
                    state={apiMode ? 'failed' : 'failed'}
                    title={source === 'cached' ? 'Offline / cached only' : 'No parent record'}
                    description={error || 'No parent record found for this ID.'}
                />
                {apiMode && (
                    <button
                        type='button'
                        onClick={() => setReloadKey((k) => k + 1)}
                        className='inline-flex items-center gap-1.5 rounded-lg bg-[#515DEF] px-3 py-1.5 text-xs font-semibold text-white'
                    >
                        <RefreshCw size={14} />
                        Retry live API
                    </button>
                )}
            </section>
        )
    }

    const addr = parent.address || {}
    const contact = parent.contact || {}
    const student = parent.student || {}

    return (
        <section className='space-y-6'>
            <div className='flex flex-wrap items-center gap-3'>
                <button
                    type='button'
                    onClick={() => navigate('/front-office/parent-management')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to list
                </button>
                {apiMode && (
                    <button
                        type='button'
                        onClick={() => setReloadKey((k) => k + 1)}
                        className='inline-flex items-center gap-1.5 rounded-lg border border-[#D9D9D9] px-3 py-1.5 text-xs font-semibold text-[#515DEF]'
                    >
                        <RefreshCw size={14} />
                        Retry live API
                    </button>
                )}
            </div>

            <IntegrationNotice
                state={source === 'live' ? 'connected' : source === 'cached' ? 'failed' : 'failed'}
                title={source === 'live' ? 'Live campus data from API' : 'Offline / cached only'}
                description={
                    source === 'live'
                        ? 'Guardian fields from the student admission record on the server.'
                        : error || 'Showing cached list data when the student detail call fails.'
                }
            />

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex flex-col sm:flex-row sm:items-center gap-4'>
                    <img
                        src={parent.profileImage || mo_user}
                        alt=''
                        className='w-20 h-20 rounded-full object-cover ring-2 ring-indigo-100'
                    />
                    <div>
                        <h1 className='text-2xl font-semibold text-black'>{parent.parentName || '—'}</h1>
                        <p className='text-sm text-[#667085] mt-1'>
                            <span className='font-medium text-[#1E1E1E]'>Parent ID: {parent.parentId || parent.id || '—'}</span>
                            {' · '}
                            <span className='text-[#808080]'>{parent.relation || '—'}</span>
                        </p>
                    </div>
                </div>
            </div>

            <Section title='Personal information'>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='Parent name' value={parent.parentName} />
                    <Field label='Gender' value={parent.gender} />
                    <Field label='Relation to student' value={parent.relation} />
                    <Field label='Occupation' value={parent.occupation} />
                    <Field label='Yearly income' value={parent.yearlyIncome} />
                    <div className='lg:col-span-3'>
                        <Field label='Street / full address' value={addr.address} />
                    </div>
                    <Field label='Country' value={addr.country} />
                    <Field label='State' value={addr.state} />
                    <Field label='City' value={addr.city} />
                    <Field label='Zip code' value={addr.zipCode} />
                    <Field label='Mobile number' value={contact.mobileNumber || parent.mobileNumber} />
                    <Field label='Alternative number' value={contact.alternativeNumber} />
                    <Field label='Email' value={contact.email || parent.email} />
                </div>
            </Section>

            <Section title='Linked student'>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    <Field label='Student name' value={student.name || parent.studentName} />
                    <Field label='Admission number' value={student.admissionNumber || parent.admissionNumber} />
                    <Field label='Class' value={student.class} />
                    <Field label='Section' value={student.section} />
                </div>
            </Section>
        </section>
    )
}

export default ViewParent
