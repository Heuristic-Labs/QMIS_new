import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { STUDENT_LOGIN_MIN_GRADE, addPortalLoginsApi, getPortalLoginsApi } from '../../../../../services/admissionsApi'

const inputClass = 'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'
const lockedClass = `${inputClass} bg-[#F5F5F5]`
const labelClass = 'text-base font-medium text-[#1E1E1E]'
const EMPTY = { parentEmail: '', parentPassword: '', studentEmail: '', studentPassword: '' }

const LoginFields = ({ kind, label, linked, values, onChange, hint }) => (
    <>
        <div className='flex flex-col gap-y-2 lg:col-span-2'>
            <label htmlFor={`${kind}PortalEmail`} className={labelClass}>{label}:</label>
            <input
                id={`${kind}PortalEmail`}
                type='email'
                value={linked || values[`${kind}Email`]}
                onChange={(e) => onChange(`${kind}Email`, e.target.value)}
                readOnly={Boolean(linked)}
                className={linked ? lockedClass : inputClass}
                placeholder={`${kind}@example.com`}
                autoComplete='off'
            />
            <p className='text-xs text-[#667085]'>{linked ? 'This login is already set up.' : hint}</p>
        </div>
        {!linked && (
            <div className='flex flex-col gap-y-2'>
                <label htmlFor={`${kind}PortalPassword`} className={labelClass}>Password:</label>
                <input
                    id={`${kind}PortalPassword`}
                    type='password'
                    value={values[`${kind}Password`]}
                    onChange={(e) => onChange(`${kind}Password`, e.target.value)}
                    className={inputClass}
                    placeholder='Enter password'
                    autoComplete='new-password'
                />
            </div>
        )}
        {linked && <div className='hidden lg:block' />}
    </>
)

const EnrolledPortalLogins = ({ admissionId }) => {
    const [logins, setLogins] = useState(null)
    const [values, setValues] = useState(EMPTY)
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let cancelled = false
        getPortalLoginsApi(admissionId)
            .then((result) => { if (!cancelled) setLogins(result) })
            .catch((err) => { if (!cancelled) setError(err?.message || 'Could not load portal logins.') })
        return () => { cancelled = true }
    }, [admissionId])

    if (!logins) {
        return <p className={`text-sm ${error ? 'text-[#B42318]' : 'text-[#667085]'}`} role={error ? 'alert' : 'status'}>{error || 'Loading portal logins…'}</p>
    }

    const canAddParent = !logins.parent_email
    const canAddStudent = logins.student_login_allowed && !logins.student_email
    const update = (key, value) => {
        setValues((current) => ({ ...current, [key]: value }))
        setError('')
    }

    const save = async (event) => {
        event.preventDefault()
        if (saving) return
        const body = {}
        if (canAddParent && values.parentEmail.trim()) {
            body.parent_account_email = values.parentEmail.trim()
            body.parent_account_password = values.parentPassword || null
        }
        if (canAddStudent && values.studentEmail.trim()) {
            body.student_account_email = values.studentEmail.trim()
            body.student_account_password = values.studentPassword || null
        }
        if (!Object.keys(body).length) {
            setError('Enter a parent or student login email.')
            return
        }
        setSaving(true)
        setError('')
        try {
            const result = await addPortalLoginsApi(admissionId, body)
            setLogins(result)
            setValues(EMPTY)
            const linkedExisting = body.parent_account_email && !result.parent_created
            toast.success(linkedExisting ? 'Linked to the existing parent login.' : 'Portal login created.')
        } catch (err) {
            setError(err?.message || 'Could not add the portal login.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <form onSubmit={save} className='space-y-5 lg:mt-4'>
            <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
                <LoginFields
                    kind='parent'
                    label='Parent login email'
                    linked={logins.parent_email}
                    values={values}
                    onChange={update}
                    hint='If this parent already has a login, leave the password blank to link this student to it.'
                />
                {(logins.student_login_allowed || logins.student_email) && (
                    <LoginFields
                        kind='student'
                        label='Student login email (optional)'
                        linked={logins.student_email}
                        values={values}
                        onChange={update}
                        hint={`Student portal login is available from Grade ${STUDENT_LOGIN_MIN_GRADE}.`}
                    />
                )}
            </div>
            {error && <p className='text-sm text-[#B42318]' role='alert'>{error}</p>}
            {(canAddParent || canAddStudent) && (
                <button type='submit' disabled={saving} className='min-h-10 rounded-lg bg-[var(--erp-indigo)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60'>
                    {saving ? 'Saving…' : 'Add login'}
                </button>
            )}
        </form>
    )
}

export default EnrolledPortalLogins
