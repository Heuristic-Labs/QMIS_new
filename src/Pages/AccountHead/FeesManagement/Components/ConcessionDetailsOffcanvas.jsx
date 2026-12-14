import React, { useEffect, useState } from 'react'
import { Download, FileText, ShieldCheck, X } from 'lucide-react'
import ConfirmAction from '../../../../Common/ui/ConfirmAction'

const SectionLabel = ({ children }) => (
    <p className='text-[10px] font-semibold text-[#808080] uppercase tracking-wide mb-2'>{children}</p>
)

const TRANSITION_MS = 300

const ConcessionDetailsOffcanvas = ({
    isOpen,
    onClose,
    concession,
    onRevoke,
    onRenew,
    busy = false,
    canManage = false,
}) => {
    const [mounted, setMounted] = useState(false)
    const [visible, setVisible] = useState(false)
    const [confirm, setConfirm] = useState(null)

    useEffect(() => {
        if (isOpen && concession) {
            setMounted(true)
            const frame = requestAnimationFrame(() => {
                requestAnimationFrame(() => setVisible(true))
            })
            return () => cancelAnimationFrame(frame)
        }

        setVisible(false)
        setConfirm(null)
        const timer = window.setTimeout(() => setMounted(false), TRANSITION_MS)
        return () => window.clearTimeout(timer)
    }, [isOpen, concession])

    useEffect(() => {
        if (!mounted) return undefined

        const handleEscape = (event) => {
            if (event.key === 'Escape' && !busy) onClose()
        }

        document.body.style.overflow = 'hidden'
        window.addEventListener('keydown', handleEscape)

        return () => {
            document.body.style.overflow = ''
            window.removeEventListener('keydown', handleEscape)
        }
    }, [mounted, onClose, busy])

    if (!mounted || !concession) return null

    const initials = String(concession.student || '')
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
    const status = String(concession.status || 'Approved')
    const isRevoked = status.toLowerCase() === 'revoked'
    const documents = Array.isArray(concession.documents) ? concession.documents : []

    const runConfirm = async () => {
        if (!confirm || busy) return
        if (confirm === 'revoke') await onRevoke?.(concession)
        if (confirm === 'renew') await onRenew?.(concession)
        setConfirm(null)
    }

    return (
        <div className='fixed inset-0 z-[100] flex justify-end'>
            <div
                className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ease-out ${
                    visible ? 'opacity-100' : 'opacity-0'
                }`}
                onClick={() => (!busy ? onClose() : undefined)}
                aria-hidden='true'
            />

            <aside
                className={`relative z-20 w-full max-w-md h-full bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-out pointer-events-auto ${
                    visible ? 'translate-x-0' : 'translate-x-full'
                }`}
            >
                <div className='flex items-center justify-between px-5 py-4 border-b border-[#F2F4F7] shrink-0'>
                    <h2 className='text-lg font-semibold text-[#1E1E1E]'>Concession Details</h2>
                    <button
                        type='button'
                        onClick={() => (!busy ? onClose() : undefined)}
                        disabled={busy}
                        className='text-[#667085] hover:text-[#FF5722] transition-colors cursor-pointer disabled:opacity-50'
                        aria-label='Close concession details'
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className='flex-1 overflow-y-auto px-5 py-5 space-y-6'>
                    <div className='flex items-start gap-4'>
                        <div className={`size-14 rounded-xl ${concession.avatarColor || 'bg-[#515DEF]'} text-white text-lg font-semibold flex items-center justify-center shrink-0`}>
                            {initials || 'ST'}
                        </div>
                        <div className='min-w-0'>
                            <h3 className='text-xl font-semibold text-[#1E1E1E]'>{concession.student}</h3>
                            <p className='text-sm text-[#667085] mt-0.5'>
                                Roll: {concession.rollNumber || '—'} · {concession.studentId}
                            </p>
                            <span className='inline-block mt-2 text-xs font-medium px-2.5 py-1 rounded-full bg-[#4CAF501A] text-[#4CAF50]'>
                                {concession.gradeSection}
                            </span>
                            <span className='inline-block mt-2 ml-2 text-xs font-medium px-2.5 py-1 rounded-full bg-[#EDEEF5] text-[#667085]'>
                                {status}
                            </span>
                        </div>
                    </div>

                    <div>
                        <SectionLabel>Applied Concession</SectionLabel>
                        <div className='rounded-xl bg-[#F5F6FA] border border-[#EDEEF5] p-4 space-y-3'>
                            <div className='flex items-center justify-between gap-3 text-sm'>
                                <span className='text-[#667085]'>Type</span>
                                <span className='font-semibold text-[#1E1E1E]'>{concession.concessionType}</span>
                            </div>
                            <div className='flex items-center justify-between gap-3 text-sm'>
                                <span className='text-[#667085]'>Policy ID</span>
                                <span className='font-semibold text-[#515DEF]'>{concession.policyId}</span>
                            </div>
                            <div className='flex items-center justify-between gap-3 text-sm'>
                                <span className='text-[#667085]'>Approval Date</span>
                                <span className='font-semibold text-[#1E1E1E]'>{concession.approvalDate}</span>
                            </div>
                        </div>
                    </div>

                    <div>
                        <SectionLabel>Financial Impact</SectionLabel>
                        <div className='grid grid-cols-2 gap-3'>
                            <div className='rounded-xl border border-[#EDEEF5] bg-white p-4'>
                                <p className='text-[10px] font-semibold text-[#808080] uppercase tracking-wide'>Standard Fee</p>
                                <p className='text-lg font-semibold text-[#1E1E1E] mt-1'>{concession.originalAmount}</p>
                            </div>
                            <div className='rounded-xl border border-[#FF572233] bg-[#FF57220D] p-4'>
                                <p className='text-[10px] font-semibold text-[#FF5722] uppercase tracking-wide'>
                                    {concession.amountType === 'PERCENT' ? 'Concession %' : 'Total Savings'}
                                </p>
                                <p className='text-lg font-semibold text-[#FF5722] mt-1'>{concession.totalSavings}</p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <SectionLabel>Supporting Documents</SectionLabel>
                        <div className='space-y-2'>
                            {documents.length === 0 ? (
                                <p className='text-sm text-[#667085]'>No supporting documents attached.</p>
                            ) : (
                                documents.map((doc) => (
                                    <div
                                        key={doc.name}
                                        className='flex items-center gap-3 rounded-xl border border-[#EDEEF5] px-3 py-3 hover:bg-[#F9F9F9] transition-colors'
                                    >
                                        <div className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${
                                            doc.icon === 'shield' ? 'bg-[#515DEF1A] text-[#515DEF]' : 'bg-[#EDEEF5] text-[#667085]'
                                        }`}
                                        >
                                            {doc.icon === 'shield' ? <ShieldCheck size={16} /> : <FileText size={16} />}
                                        </div>
                                        <p className='flex-1 text-sm font-medium text-[#1E1E1E] truncate'>{doc.name}</p>
                                        <button
                                            type='button'
                                            className='text-[#667085] hover:text-[#515DEF] cursor-pointer shrink-0'
                                            aria-label={`Download ${doc.name}`}
                                        >
                                            <Download size={16} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>

                <div className='relative z-30 shrink-0 border-t border-[#F2F4F7] bg-[#FAFAFA] px-5 py-4 space-y-3'>
                    <button
                        type='button'
                        onClick={() => (!busy ? onClose() : undefined)}
                        disabled={busy}
                        className='w-full text-sm font-medium text-[#667085] border border-[#D9D9D9] bg-white px-4 py-2.5 rounded-md hover:bg-[#F9F9F9] transition-colors cursor-pointer disabled:opacity-50'
                    >
                        Close
                    </button>
                    {canManage ? (
                        <div className='flex gap-3'>
                            <button
                                type='button'
                                disabled={busy}
                                onClick={() => setConfirm('renew')}
                                title={isRevoked
                                    ? 'Restore this concession on fee installments'
                                    : 'Re-apply this concession percent to fee installments'}
                                className='flex-1 bg-[#515DEF] text-white text-sm font-medium px-4 py-2.5 rounded-md hover:opacity-90 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                            >
                                {busy && confirm === 'renew' ? 'Renewing…' : 'Renew Concession'}
                            </button>
                            <button
                                type='button'
                                disabled={busy || isRevoked}
                                onClick={() => setConfirm('revoke')}
                                title={isRevoked ? 'Already revoked' : 'Remove this concession from fee installments'}
                                className='px-5 py-2.5 text-sm font-medium text-[#FF5722] border border-[#FF5722] rounded-md hover:bg-[#FF57220D] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                            >
                                {busy && confirm === 'revoke' ? 'Revoking…' : 'Revoke'}
                            </button>
                        </div>
                    ) : (
                        <p className='text-xs text-[#667085] text-center'>
                            Only Account Head / Finance Manager can renew or revoke concessions.
                        </p>
                    )}
                </div>
            </aside>

            <ConfirmAction
                open={Boolean(confirm)}
                onClose={() => (!busy ? setConfirm(null) : undefined)}
                onConfirm={runConfirm}
                title={confirm === 'revoke' ? 'Revoke this concession?' : 'Renew this concession?'}
                description={
                    confirm === 'revoke'
                        ? 'Fee installments for this student will lose the staff-child concession amounts.'
                        : 'The concession percent will be reapplied to matching fee installments.'
                }
                confirmLabel={confirm === 'revoke' ? 'Revoke now' : 'Renew now'}
                tone={confirm === 'revoke' ? 'danger' : 'primary'}
                busy={busy}
            />
        </div>
    )
}

export default ConcessionDetailsOffcanvas
