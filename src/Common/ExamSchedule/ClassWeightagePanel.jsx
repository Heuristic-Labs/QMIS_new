import { useEffect, useMemo, useState } from 'react'
import { getExamWeightageApi, setExamWeightageApi } from '../../services/examsApi'

/**
 * Class-wide exam weightage. Once any exam for the class has a start date of today or earlier,
 * the server refuses the change for the whole class.
 */
const ClassWeightagePanel = ({ className }) => {
    const [rows, setRows] = useState([{ examType: 'MIDTERM', weight: '100' }])
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)
    const [locked, setLocked] = useState(false)

    useEffect(() => {
        if (!className) {
            setLocked(false)
            return undefined
        }
        let cancelled = false
        getExamWeightageApi(className)
            .then((current) => {
                if (cancelled) return
                const isLocked = Boolean(current?.locked)
                setLocked(isLocked)
                const weights = Array.isArray(current?.weights) ? current.weights : []
                if (weights.length) {
                    setRows(weights.map((item) => ({ examType: item.examType || '', weight: String(item.weight ?? '') })))
                }
                setError(isLocked ? 'An exam cycle has started for this class; weightage is locked.' : '')
                setMessage('')
            })
            .catch(() => {
                if (!cancelled) setLocked(false)
            })
        return () => { cancelled = true }
    }, [className])

    const total = useMemo(
        () => rows.reduce((sum, row) => sum + (Number(row.weight) || 0), 0),
        [rows],
    )

    const save = async () => {
        if (!className) {
            setError('Select the class before changing weightage.')
            return
        }
        if (total !== 100) {
            setError('Weightage for the class must total 100.')
            return
        }
        setSaving(true)
        setError('')
        setMessage('')
        try {
            const current = await getExamWeightageApi(className)
            if (current?.locked) {
                setLocked(true)
                setError('An exam cycle has started for this class; weightage is locked.')
                return
            }
            const saved = await setExamWeightageApi(className, rows.map((row) => ({
                examType: String(row.examType || '').trim(),
                weight: Number(row.weight),
            })))
            setMessage(saved?.locked
                ? 'An exam cycle has started for this class; weightage is locked.'
                : 'Weightage saved for this class.')
        } catch (err) {
            setError(err?.message || 'Weightage could not be saved.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className='rounded-xl border border-[#E4E7EC] p-4 space-y-3'>
            <h3 className='text-base font-semibold text-black'>Class weightage</h3>
            <p className='text-sm text-[#667085]'>
                Weightage applies to the whole class. It is refused once any exam for this class has started.
            </p>
            {rows.map((row, index) => (
                <div key={`${row.examType}-${index}`} className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                    <input
                        value={row.examType}
                        disabled={locked}
                        onChange={(event) => setRows((current) => current.map((item, i) => (i === index ? { ...item, examType: event.target.value } : item)))}
                        placeholder='Exam type code'
                        className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                    />
                    <input
                        type='number'
                        min='0'
                        max='100'
                        disabled={locked}
                        value={row.weight}
                        onChange={(event) => setRows((current) => current.map((item, i) => (i === index ? { ...item, weight: event.target.value } : item)))}
                        className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2'
                    />
                    <button
                        type='button'
                        disabled={locked || rows.length === 1}
                        onClick={() => setRows((current) => current.filter((_, i) => i !== index))}
                        className='text-sm border border-[#D9D9D9] rounded-md px-3 py-2'
                    >
                        Remove
                    </button>
                </div>
            ))}
            <div className='flex flex-wrap gap-3'>
                <button type='button' disabled={locked} onClick={() => setRows((current) => [...current, { examType: '', weight: '0' }])} className='text-sm border border-[#D9D9D9] rounded-md px-3 py-2'>Add exam type</button>
                <button
                    type='button'
                    onClick={save}
                    disabled={saving || locked}
                    className='bg-[#515DEF] text-white text-sm rounded-md px-3 py-2 cursor-pointer disabled:opacity-60'
                >
                    {saving ? 'Saving…' : 'Save weightage'}
                </button>
                <span className='text-sm text-[#667085] self-center'>Total {total}%</span>
            </div>
            {error && <p role='alert' className='text-sm text-rose-700'>{error}</p>}
            {message && <p role='status' className='text-sm text-[#176B35]'>{message}</p>}
        </div>
    )
}

export default ClassWeightagePanel
