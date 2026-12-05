import React, { useCallback, useEffect, useState } from 'react'
import { Receipt, ShieldCheck, X } from 'lucide-react'
import { toast } from 'react-toastify'
import {
    collectRegistrationFeeApi,
    listFeePendingAdmissionsApi,
    waiveRegistrationFeeApi,
} from '../../../services/admissionsApi'
import { useAuth } from '../../../context/AuthContext'
import { useFinance } from '../financeDomain/FinanceContext'

const PAYMENT_MODES = [
    { value: 'CASH', label: 'Cash' },
    { value: 'UPI', label: 'UPI / QR Code' },
    { value: 'BANK_TRANSFER', label: 'Bank Transfer (NEFT/RTGS)' },
    { value: 'CARD', label: 'POS Terminal Card' },
    { value: 'CHEQUE', label: 'Cheque' },
]

const parseFeeAmount = (raw) => {
    const normalized = String(raw || '').replace(/₹/g, '').replace(/,/g, '').trim()
    if (!normalized) return ''
    const value = Number(normalized)
    return Number.isFinite(value) ? String(value) : ''
}

/**
 * Finance clearance queue. Admissions cannot enrol until the registration fee is zero,
 * receipted here by Finance, or waived — a Paid / Waived choice on the admission form does not count.
 */
const AdmissionFeeWaivers = () => {
    const { name: authName, email: authEmail } = useAuth()
    const { reloadFinance } = useFinance()
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reasons, setReasons] = useState({})
    const [savingId, setSavingId] = useState('')
    const [collectRow, setCollectRow] = useState(null)
    const [paymentMode, setPaymentMode] = useState('CASH')
    const [feeAmount, setFeeAmount] = useState('')
    const [referenceNumber, setReferenceNumber] = useState('')
    const [remarks, setRemarks] = useState('')

    const load = useCallback(() => {
        setLoading(true)
        setError('')
        return listFeePendingAdmissionsApi()
            .then((data) => setRows(Array.isArray(data) ? data : []))
            .catch((err) => setError(err?.message || 'Could not load admissions awaiting fee clearance.'))
            .finally(() => setLoading(false))
    }, [])

    useEffect(() => { load() }, [load])

    const openCollect = (row) => {
        setCollectRow(row)
        setPaymentMode('CASH')
        setFeeAmount(parseFeeAmount(row.registrationFees) || '')
        setReferenceNumber('')
        setRemarks(`Admission / registration fee collected at Finance desk (${authName || authEmail || 'Account Head'}).`)
    }

    const closeCollect = () => {
        setCollectRow(null)
        setSavingId('')
    }

    const collect = async (event) => {
        event.preventDefault()
        if (!collectRow) return
        const amount = Number(feeAmount)
        if (!Number.isFinite(amount) || amount <= 0) {
            toast.error('Enter a valid fee amount.')
            return
        }
        setSavingId(collectRow.id)
        try {
            const result = await collectRegistrationFeeApi(collectRow.id, {
                amount,
                paymentMode,
                referenceNumber,
                remarks,
                collectedBy: authName || authEmail || '',
                details: paymentMode === 'CHEQUE' ? { chequeNo: referenceNumber } : {},
            })
            const receiptNo = result?.receipt?.receiptNo || 'receipt'
            if (result?.feeCleared) {
                toast.success(
                    `Fee collected for ${collectRow.studentName}. Receipt ${receiptNo}. Front Office can enrol the student.`
                )
            } else {
                toast.success(
                    `Payment recorded (${receiptNo}). Cheque must clear before enrolment is allowed.`
                )
            }
            closeCollect()
            await load()
            try { await reloadFinance?.() } catch { /* dashboard refresh is best-effort */ }
        } catch (err) {
            toast.error(err?.message || 'Could not record the fee payment.')
        } finally {
            setSavingId('')
        }
    }

    const waive = async (row) => {
        const reason = String(reasons[row.id] || '').trim()
        if (reason.length < 3) {
            toast.error('Enter a reason for the waiver.')
            return
        }
        setSavingId(row.id)
        try {
            await waiveRegistrationFeeApi(row.id, reason)
            toast.success(`Registration fee waived for ${row.studentName} (${row.admissionCode}).`)
            setReasons((prev) => ({ ...prev, [row.id]: '' }))
            await load()
        } catch (err) {
            toast.error(err?.message || 'Could not record the waiver.')
        } finally {
            setSavingId('')
        }
    }

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-[#0C1E5B]'>Admission Fee Clearances</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    Collect the registration / admission fee at the desk (preferred), or record an approved waiver.
                    A settled Finance receipt clears the enrolment gate for Front Office.
                </p>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <table className='w-full text-sm text-left'>
                    <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap'>
                        <tr>
                            {['Admission No', 'Student', 'Class', 'Registration Fee', 'Waiver Reason', 'Action'].map((label) => (
                                <th key={label} className='px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'>{label}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading && (
                            <tr><td colSpan={6} className='px-2 py-6 text-center text-[#667085]'>Loading…</td></tr>
                        )}
                        {!loading && error && (
                            <tr><td colSpan={6} className='px-2 py-6 text-center text-[#B42318]'>{error}</td></tr>
                        )}
                        {!loading && !error && rows.length === 0 && (
                            <tr><td colSpan={6} className='px-2 py-6 text-center text-[#667085]'>No admissions are waiting on a registration fee.</td></tr>
                        )}
                        {!loading && !error && rows.map((row) => (
                            <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                <td className='px-2 py-3 font-medium text-[#1E1E1E]'>{row.admissionCode}</td>
                                <td className='px-2 py-3'>{row.studentName}</td>
                                <td className='px-2 py-3'>{row.className}</td>
                                <td className='px-2 py-3'>{row.registrationFees || '—'}</td>
                                <td className='px-2 py-3'>
                                    <input
                                        value={reasons[row.id] || ''}
                                        onChange={(event) => setReasons((prev) => ({ ...prev, [row.id]: event.target.value }))}
                                        placeholder='Reason (waiver only)'
                                        maxLength={500}
                                        className='text-sm border border-[#D9D9D9] rounded-md px-2 py-1.5 w-full min-w-[180px]'
                                    />
                                </td>
                                <td className='px-2 py-3'>
                                    <div className='flex flex-wrap gap-2'>
                                        <button
                                            type='button'
                                            disabled={savingId === row.id}
                                            onClick={() => openCollect(row)}
                                            className='inline-flex items-center gap-1.5 bg-[#515DEF] text-white text-sm px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-50'
                                        >
                                            <Receipt size={14} /> Collect fee
                                        </button>
                                        <button
                                            type='button'
                                            disabled={savingId === row.id}
                                            onClick={() => waive(row)}
                                            className='bg-white border border-[#D0D5DD] text-[#344054] text-sm px-3 py-1.5 rounded-md cursor-pointer disabled:opacity-50'
                                        >
                                            {savingId === row.id ? 'Saving…' : 'Waive fee'}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {collectRow && (
                <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs'>
                    <div className='bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden'>
                        <div className='px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50'>
                            <div className='flex items-center gap-2'>
                                <ShieldCheck size={20} className='text-indigo-600' />
                                <div>
                                    <h3 className='text-sm font-bold text-slate-900'>Collect admission / registration fee</h3>
                                    <p className='text-[11px] text-slate-500'>
                                        {collectRow.studentName} ({collectRow.admissionCode}) · {collectRow.className || 'Class pending'}
                                    </p>
                                </div>
                            </div>
                            <button type='button' onClick={closeCollect} className='p-1 text-slate-400 hover:text-slate-600 rounded-lg'>
                                <X size={18} />
                            </button>
                        </div>

                        <form onSubmit={collect} className='p-6 space-y-4 text-xs'>
                            <div className='p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-900'>
                                <p className='font-semibold'>Clears Pending Finance Approval</p>
                                <p className='text-[11px] text-indigo-700 mt-1'>
                                    A settled desk receipt is stored on the Finance server. Front Office can then enrol the student.
                                    Cheque payments stay held until cleared.
                                </p>
                            </div>

                            <div className='grid grid-cols-2 gap-3'>
                                <div>
                                    <label className='block font-semibold text-slate-700 mb-1'>Amount (₹)</label>
                                    <input
                                        type='number'
                                        min='1'
                                        step='0.01'
                                        required
                                        value={feeAmount}
                                        onChange={(e) => setFeeAmount(e.target.value)}
                                        className='w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-900'
                                    />
                                </div>
                                <div>
                                    <label className='block font-semibold text-slate-700 mb-1'>Payment mode</label>
                                    <select
                                        value={paymentMode}
                                        onChange={(e) => setPaymentMode(e.target.value)}
                                        className='w-full px-3 py-2 bg-white border border-slate-200 rounded-xl'
                                    >
                                        {PAYMENT_MODES.map((mode) => (
                                            <option key={mode.value} value={mode.value}>{mode.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className='block font-semibold text-slate-700 mb-1'>
                                    {paymentMode === 'CHEQUE' ? 'Cheque number' : 'Transaction / UTR reference (optional)'}
                                </label>
                                <input
                                    type='text'
                                    value={referenceNumber}
                                    onChange={(e) => setReferenceNumber(e.target.value)}
                                    placeholder={paymentMode === 'CHEQUE' ? 'CHQ-001248' : 'e.g. UTR-994821'}
                                    className='w-full px-3 py-2 bg-white border border-slate-200 rounded-xl'
                                />
                            </div>

                            <div>
                                <label className='block font-semibold text-slate-700 mb-1'>Remarks</label>
                                <textarea
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    rows={2}
                                    className='w-full px-3 py-2 bg-white border border-slate-200 rounded-xl resize-none'
                                />
                            </div>

                            <div className='pt-3 border-t border-slate-100 flex items-center justify-end gap-2'>
                                <button
                                    type='button'
                                    onClick={closeCollect}
                                    className='px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl font-medium'
                                >
                                    Cancel
                                </button>
                                <button
                                    type='submit'
                                    disabled={savingId === collectRow.id}
                                    className='px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-xs flex items-center gap-1.5 disabled:opacity-50'
                                >
                                    <Receipt size={14} />
                                    {savingId === collectRow.id ? 'Recording…' : 'Confirm payment'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    )
}

export default AdmissionFeeWaivers
