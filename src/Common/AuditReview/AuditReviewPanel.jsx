import { useEffect, useState } from 'react'
import { listAuditReviewDecisionsApi, recordAuditReviewDecisionApi } from '../../services/campusAuditApi'

const ACTIONS = [
    { id: 'accept', label: 'Accept' },
    { id: 'decline', label: 'Decline' },
    { id: 'resubmit', label: 'Resubmit' },
]

const OPEN_STATUSES = new Set(['Submitted', 'Under Review', 'RCA Submitted'])

const streamKey = (stream) => (stream === 'QUALITY' ? 'quality' : 'process')
const kindKey = (kind) => (String(kind || '').toLowerCase() === 'rca' ? 'rca' : 'atr')

export default function AuditReviewPanel({ recordId, kind, stream, onRecorded }) {
    const [review, setReview] = useState(null)
    const [remarks, setRemarks] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let cancelled = false
        if (!recordId) {
            setLoading(false)
            return undefined
        }
        setLoading(true)
        listAuditReviewDecisionsApi(streamKey(stream), kindKey(kind), recordId)
            .then((payload) => {
                if (!cancelled) {
                    setReview(payload)
                    setError('')
                }
            })
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'The decision history could not be loaded.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => { cancelled = true }
    }, [recordId, kind, stream])

    const status = review?.status || ''
    const canDecide = OPEN_STATUSES.has(status)

    const submit = async (decision) => {
        if (saving) return
        if ((decision === 'decline' || decision === 'resubmit') && !remarks.trim()) {
            setError('Remarks are required to decline or resubmit.')
            return
        }
        setSaving(true)
        setError('')
        try {
            const payload = await recordAuditReviewDecisionApi(
                streamKey(stream),
                kindKey(kind),
                recordId,
                decision,
                remarks.trim(),
            )
            setReview(payload)
            setRemarks('')
            if (onRecorded) await onRecorded()
        } catch (err) {
            setError(err?.message || 'The decision was not recorded.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
            <div>
                <h3 className='text-base font-semibold'>{kind} decision</h3>
                <p className='text-sm text-[#667085]'>
                    Accept, decline, and resubmit are stored as auditor decisions. The status below is the one returned by the server.
                </p>
            </div>
            {loading ? <p className='text-sm text-[#667085]'>Loading the recorded decision…</p> : null}
            {error ? <p className='text-sm text-[#B42318]' role='alert'>{error}</p> : null}
            {review ? (
                <p className='text-sm text-[#1E1E1E]'>
                    Status: <span className='font-semibold'>{review.status || '—'}</span>
                    {review.decidedAt ? ` · Server time ${review.decidedAt}` : ''}
                </p>
            ) : null}
            {canDecide ? (
                <div className='space-y-3'>
                    <label className='block text-sm text-[#344054]'>
                        Remarks
                        <textarea
                            value={remarks}
                            onChange={(event) => setRemarks(event.target.value)}
                            rows={3}
                            className='mt-1 w-full rounded-lg border border-[#D0D5DD] px-3 py-2 text-sm'
                            placeholder='Required for decline and resubmit'
                        />
                    </label>
                    <div className='flex flex-wrap gap-2'>
                        {ACTIONS.map((action) => (
                            <button
                                key={action.id}
                                type='button'
                                disabled={saving}
                                onClick={() => submit(action.id)}
                                className='rounded-md border border-[#515DEF] px-4 py-2 text-sm text-[#515DEF] disabled:opacity-60'
                            >
                                {saving ? 'Saving…' : action.label}
                            </button>
                        ))}
                    </div>
                </div>
            ) : review ? (
                <p className='text-sm text-[#667085]'>
                    This {kind} is {status || 'not open'}. Another decision waits until it is submitted again.
                </p>
            ) : null}
            {review?.decisions?.length ? (
                <ul className='space-y-2'>
                    {review.decisions.map((item) => (
                        <li key={`${item.decidedAt}-${item.decision}`} className='rounded-lg bg-[#F8F9FC] px-3 py-2 text-sm'>
                            <span className='font-medium'>{item.status}</span>
                            {' · '}
                            {item.decision}
                            {item.actorEmail ? ` · ${item.actorEmail}` : ''}
                            {item.decidedAt ? ` · ${item.decidedAt}` : ''}
                            {item.remarks ? <span className='block text-[#667085]'>{item.remarks}</span> : null}
                        </li>
                    ))}
                </ul>
            ) : null}
        </div>
    )
}
