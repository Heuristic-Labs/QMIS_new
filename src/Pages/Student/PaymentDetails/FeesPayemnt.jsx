import React, { useState, useEffect, useCallback } from 'react'
import { History, Smartphone, RotateCcw, Plus, X } from 'lucide-react'
import { toast } from 'react-toastify'
import { useFinance } from '../../AccountHead/financeDomain/FinanceContext'
import { DEFAULT_ACADEMIC_YEAR } from '../../AccountHead/financeDomain/financeConstants'
import { formatCurrency, groupInstallmentsByMonth } from '../../AccountHead/financeDomain/financeHelpers'
import FeeInstallmentCard from '../../AccountHead/FeesManagement/Components/FeeInstallmentCard'
import RazorpayCheckoutModal from '../../AccountHead/FeesManagement/Components/RazorpayCheckoutModal'
import { gatewayConfirmApi, gatewayIntentApi, pullMyFees } from '../../../services/financeApi'
import PaymentHistoryDrawer from '../../AccountHead/FeesManagement/Components/PaymentHistoryDrawer'
import ReceiptDetailsDrawer from '../../AccountHead/FeesManagement/Components/ReceiptDetailsDrawer'
import StudentFeeSummary from '../../AccountHead/FeesManagement/Components/StudentFeeSummary'
import { useActiveStudent } from '../../../context/ActiveStudentContext'
import EntryClosureGate from '../../../Common/demoDomain/EntryClosureGate'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import { feeService } from '../../../services/modules/feeService'

const FeesPayemnt = () => {
    const {
        reprintReceipt,
        sendReceipt,
    } = useFinance()

    const { activeStudent } = useActiveStudent()
    const [myFees, setMyFees] = useState(null)
    const [feesStatus, setFeesStatus] = useState('loading')
    const [feesError, setFeesError] = useState('')
    const reloadFees = useCallback(() => {
        setFeesStatus('loading')
        setFeesError('')
        return pullMyFees()
            .then((payload) => {
                setMyFees(payload)
                setFeesStatus('ready')
            })
            .catch((error) => {
                setMyFees(null)
                setFeesStatus('error')
                setFeesError(error?.message || 'Fee dues could not be loaded from the server.')
            })
    }, [])
    useEffect(() => {
        reloadFees()
    }, [reloadFees, activeStudent?.id])
    const ledger = myFees?.data
    const sourceStudents = Array.isArray(ledger?.students) ? ledger.students : []
    const admissionNumber = activeStudent?.admissionNumber || activeStudent?.admissionNo
    const student = sourceStudents.find((item) => (
        item.id === activeStudent?.id
        || item.admissionNo === admissionNumber
        || item.admissionNumber === admissionNumber
    )) || sourceStudents[0] || null
    const academicYear = student?.academicYear || DEFAULT_ACADEMIC_YEAR
    const [view, setView] = useState('pay')
    const [selectedIds, setSelectedIds] = useState([])
    const [checkoutOpen, setCheckoutOpen] = useState(false)
    const [historyOpen, setHistoryOpen] = useState(false)
    const [receipt, setReceipt] = useState(null)

    // Fee refund states
    const [refundRequests, setRefundRequests] = useState([])
    const [loadingRefunds, setLoadingRefunds] = useState(false)
    const [refundModalOpen, setRefundModalOpen] = useState(false)
    const [submittingRefund, setSubmittingRefund] = useState(false)
    const [refundForm, setRefundForm] = useState({
        refundCategory: 'Tuition Excess',
        refundAmount: '',
        reason: '',
        bankName: '',
        accountNumber: '',
        ifscCode: '',
        accountHolder: '',
    })

    const loadRefunds = useCallback(async () => {
        if (!student?.id) return
        setLoadingRefunds(true)
        try {
            const res = await feeService.getRefundRequests({ studentId: student.id })
            if (res.success && Array.isArray(res.data)) {
                setRefundRequests(res.data.filter((r) => !r.studentId || r.studentId === student.id))
            }
        } catch (err) {
            console.error('Failed to load student refund requests:', err)
        } finally {
            setLoadingRefunds(false)
        }
    }, [student?.id])

    useEffect(() => {
        if (view === 'refunds') {
            loadRefunds()
        }
    }, [view, loadRefunds])

    const handleRequestRefund = async (e) => {
        e.preventDefault()
        if (!refundForm.refundAmount || Number(refundForm.refundAmount) <= 0) {
            toast.error('Please enter a valid refund amount')
            return
        }
        if (!refundForm.reason.trim()) {
            toast.error('Please provide a reason for the refund')
            return
        }
        setSubmittingRefund(true)
        try {
            const res = await feeService.requestRefund({
                studentId: student?.id,
                studentName: student?.name || activeStudent?.name || 'Student',
                refundAmount: Number(refundForm.refundAmount),
                refundCategory: refundForm.refundCategory,
                reason: refundForm.reason.trim(),
                requesterRole: 'student',
                requesterName: student?.name || 'Student',
                beneficiaryBankDetails: {
                    bankName: refundForm.bankName || 'State Bank of India',
                    accountHolder: refundForm.accountHolder || student?.name || 'Student',
                    accountNumber: refundForm.accountNumber || 'Pending Submission',
                    ifscCode: refundForm.ifscCode || 'Pending IFSC',
                },
            })
            if (res.success) {
                toast.success('Fee refund request submitted successfully.')
                setRefundModalOpen(false)
                setRefundForm({
                    refundCategory: 'Tuition Excess',
                    refundAmount: '',
                    reason: '',
                    bankName: '',
                    accountNumber: '',
                    ifscCode: '',
                    accountHolder: '',
                })
                await loadRefunds()
            } else {
                toast.error(res.error || 'Failed to submit refund request')
            }
        } catch (err) {
            toast.error(err.message || 'Error submitting refund request')
        } finally {
            setSubmittingRefund(false)
        }
    }

    // Portal dues come only from GET /finance/my-fees — never desk FinanceContext / local ledger.
    const installments = ((ledger?.installments || []).filter((row) => String(row.studentId) === String(student?.id))).map((row) => {
        const balance = Number(row.balanceAmount ?? row.balance ?? 0)
        const status = String(row.status || '').toUpperCase()
        return {
            ...row,
            balanceAmount: balance,
            payable: balance > 0 && status !== 'PAID' && status !== 'WAIVED',
        }
    })
    const summary = {
        totalFee: installments.reduce((sum, row) => sum + Number(row.netAmount || row.amount || 0), 0),
        totalConcession: installments.reduce((sum, row) => sum + Number(row.concessionAmount || 0), 0),
        totalFine: installments.reduce((sum, row) => sum + Number(row.fineAmount || 0), 0),
        netPayable: installments.reduce((sum, row) => sum + Number(row.netAmount || row.amount || 0), 0),
        paid: installments.reduce((sum, row) => sum + Number(row.paidAmount || 0), 0),
        outstanding: installments.reduce((sum, row) => sum + Number(row.balanceAmount || 0), 0),
    }
    const grouped = groupInstallmentsByMonth(installments)
    const studentReceipts = (ledger?.receipts || []).filter((item) => item.studentId === student?.id)

    const allocations = selectedIds.map((id) => {
        const row = installments.find((item) => item.id === id)
        return row ? { installmentId: id, amount: row.balanceAmount } : null
    }).filter(Boolean)
    const totalAmount = allocations.reduce((sum, item) => sum + item.amount, 0)
    const payNowDisabled = !student || totalAmount < 1
    const payNowHint = !student
        ? 'Select a linked student with fee dues.'
        : totalAmount < 1
            ? 'Select at least one unpaid instalment (minimum ₹1).'
            : ''

    const createIntent = async () => {
        const result = await gatewayIntentApi({
            studentId: student.id,
            amount: totalAmount,
            installmentIds: selectedIds,
        })
        return result.intent || result
    }

    const confirmPayment = async (payload) => {
        const result = await gatewayConfirmApi(payload)
        await reloadFees()
        return result
    }

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex gap-6 border-b border-[#F2F4F7]'>
                    {[
                        { id: 'pay', label: 'Make Payment' },
                        { id: 'history', label: 'Transaction History' },
                        { id: 'refunds', label: 'Refund Requests' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type='button'
                            onClick={() => setView(tab.id)}
                            className={`pb-3 text-sm font-medium cursor-pointer ${view === tab.id ? 'text-[#515DEF] border-b-2 border-[#515DEF]' : 'text-[#808080]'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className='mt-4'>
                    <select value={academicYear} readOnly className='w-full max-w-xs text-sm border border-[#D9D9D9] rounded-md px-3 py-2.5'>
                        <option>{academicYear}</option>
                    </select>
                </div>
            </div>

            <EntryClosureGate moduleName='Finance' actor={activeStudent?.name || 'Student'} />
            <IntegrationNotice
                state={feesStatus === 'error' ? 'failed' : feesStatus === 'loading' ? 'syncing' : 'connected'}
                title={feesStatus === 'error' ? 'Fee dues could not be loaded' : feesStatus === 'loading' ? 'Loading fee dues…' : 'Connected to /finance/my-fees'}
                description={feesStatus === 'error'
                    ? (feesError || 'Sign in again or ask Finance to confirm fee structures for this child.')
                    : feesStatus === 'loading'
                        ? 'Fetching outstanding instalments for the signed-in student or selected child.'
                        : 'Pay Now opens Razorpay via gateway-intent. Without RAZORPAY keys the fee stays unpaid after refresh.'}
            />
            {feesStatus === 'loading' && (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Loading fee dues…
                </div>
            )}
            {feesStatus === 'error' && (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center space-y-3'>
                    <p className='text-[#B42318]'>{feesError}</p>
                    <button
                        type='button'
                        onClick={() => reloadFees()}
                        className='text-sm font-semibold text-[#515DEF] hover:underline cursor-pointer'
                    >
                        Retry
                    </button>
                </div>
            )}
            {feesStatus === 'ready' && !student && (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    No fee ledger rows for the selected student. Enrolment and fee structures must exist on the server first.
                </div>
            )}
            {view === 'pay' && feesStatus === 'ready' && student && (
                <>
                    <StudentFeeSummary summary={summary} />
                    {grouped.length === 0 ? (
                        <div className='bg-white rounded-2xl shadow-md p-6 text-sm text-[#667085]'>
                            No instalments on this fee ledger yet.
                        </div>
                    ) : null}
                    {grouped.map((group) => (
                        <div key={group.label} className='space-y-3'>
                            <h3 className='text-base font-semibold'>{group.label}</h3>
                            {group.items.map((item) => (
                                <FeeInstallmentCard
                                    key={item.id}
                                    installment={item}
                                    selected={selectedIds.includes(item.id)}
                                    onToggle={(row) => {
                                        if (!row.payable) return
                                        setSelectedIds((prev) => prev.includes(row.id) ? prev.filter((id) => id !== row.id) : [...prev, row.id])
                                    }}
                                />
                            ))}
                        </div>
                    ))}
                    <div className='bg-white rounded-2xl shadow-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                        <div>
                            <p className='font-semibold'>Total Amount {formatCurrency(totalAmount)}</p>
                            {payNowHint ? <p className='text-xs text-[#667085] mt-1'>{payNowHint}</p> : null}
                        </div>
                        <div className='flex gap-2'>
                            <button type='button' onClick={() => setHistoryOpen(true)} className='inline-flex items-center gap-2 text-sm border border-[#515DEF] text-[#515DEF] px-3 py-2 rounded-md cursor-pointer'>
                                <History size={14} /> History
                            </button>
                            <button
                                type='button'
                                disabled={payNowDisabled}
                                title={payNowHint || 'Pay selected instalments'}
                                onClick={() => setCheckoutOpen(true)}
                                className='inline-flex items-center gap-2 bg-[#FF9800] text-white px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                            >
                                <Smartphone size={16} /> Pay Now
                            </button>
                        </div>
                    </div>
                </>
            )}

            {view === 'history' && feesStatus === 'ready' && student && (
                <div className='bg-white rounded-2xl shadow-md p-4 space-y-3'>
                    {studentReceipts.length === 0 && <p className='text-sm text-[#667085]'>No transactions yet.</p>}
                    {studentReceipts.map((item) => (
                        <button key={item.id} type='button' onClick={() => setReceipt(item)} className='w-full text-left border border-[#EDEEF5] rounded-xl p-3 cursor-pointer'>
                            <p className='font-medium'>{item.receiptNo}</p>
                            <p className='text-sm text-[#667085]'>{formatCurrency(item.amountPaid)} · {item.paymentMode}</p>
                        </button>
                    ))}
                </div>
            )}

            {view === 'refunds' && feesStatus === 'ready' && student && (
                <div className='bg-white rounded-2xl shadow-md p-5 space-y-4'>
                    <div className='flex flex-wrap items-center justify-between gap-3 border-b border-[#F2F4F7] pb-4'>
                        <div>
                            <h3 className='text-base font-semibold text-[var(--erp-ink)]'>Fee Refund Applications</h3>
                            <p className='text-xs text-[var(--erp-muted)]'>
                                Governed 6-stage lifecycle with JD and accounts approvals for excess fees, caution deposit & hostel credits.
                            </p>
                        </div>
                        <button
                            type='button'
                            onClick={() => setRefundModalOpen(true)}
                            className='inline-flex items-center gap-2 rounded-lg bg-[var(--erp-indigo)] px-4 py-2 text-sm font-semibold text-white cursor-pointer hover:opacity-90'
                        >
                            <Plus size={16} /> Request Fee Refund
                        </button>
                    </div>

                    {loadingRefunds ? (
                        <div className='py-8 text-center text-sm text-[var(--erp-muted)]'>Loading refund status...</div>
                    ) : refundRequests.length === 0 ? (
                        <div className='rounded-xl border border-dashed border-[var(--erp-line-strong)] p-8 text-center'>
                            <RotateCcw className='mx-auto mb-2 text-[var(--erp-muted)]' size={32} />
                            <p className='text-sm font-semibold text-[var(--erp-ink)]'>No refund requests submitted</p>
                            <p className='mt-1 text-xs text-[var(--erp-muted)]'>
                                If you have excess payments, caution deposits, or cancelled transport/hostel terms, submit a refund claim above.
                            </p>
                        </div>
                    ) : (
                        <div className='space-y-3'>
                            {refundRequests.map((req) => (
                                <div key={req.id} className='rounded-xl border border-[var(--erp-line)] p-4 hover:border-[var(--erp-line-strong)]'>
                                    <div className='flex flex-wrap items-center justify-between gap-2'>
                                        <div>
                                            <div className='flex items-center gap-2'>
                                                <span className='font-semibold text-sm text-[var(--erp-ink)]'>{req.refundCategory || 'Fee Refund'}</span>
                                                <span className='rounded bg-[var(--erp-canvas)] px-2 py-0.5 text-xs text-[var(--erp-muted)]'>{req.refundVoucherNumber || req.id}</span>
                                            </div>
                                            <p className='mt-1 text-xs text-[var(--erp-muted)]'>Reason: {req.reason}</p>
                                        </div>
                                        <div className='text-right'>
                                            <div className='text-base font-bold text-[var(--erp-ink)]'>{formatCurrency(req.refundAmount)}</div>
                                            <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                req.status === 'Disbursed' ? 'bg-[#4CAF5022] text-[#4CAF50]' :
                                                req.status === 'Approved' ? 'bg-[#515DEF22] text-[#515DEF]' :
                                                req.status === 'Rejected' ? 'bg-[#FF572222] text-[#FF5722]' :
                                                'bg-[#FF980022] text-[#FF9800]'
                                            }`}>
                                                {req.status}
                                            </span>
                                        </div>
                                    </div>
                                    {req.beneficiaryBankDetails?.bankName && (
                                        <div className='mt-3 flex flex-wrap gap-4 border-t border-[var(--erp-line)] pt-2 text-xs text-[var(--erp-muted)]'>
                                            <span>Bank: {req.beneficiaryBankDetails.bankName}</span>
                                            <span>A/C: {req.beneficiaryBankDetails.accountNumber}</span>
                                            <span>IFSC: {req.beneficiaryBankDetails.ifscCode}</span>
                                            {req.disbursementMode && (
                                                <span className='font-semibold text-[var(--erp-indigo)]'>Disbursed via {req.disbursementMode} ({req.disbursementReference || req.chequeNumber})</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Request Refund Modal */}
            {refundModalOpen && (
                <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'>
                    <div className='w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl'>
                        <div className='flex items-center justify-between border-b border-[var(--erp-line)] pb-3'>
                            <h3 className='text-base font-semibold text-[var(--erp-ink)]'>Request Fee Refund</h3>
                            <button
                                type='button'
                                onClick={() => setRefundModalOpen(false)}
                                className='rounded p-1 text-[var(--erp-muted)] hover:bg-[var(--erp-canvas)]'
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleRequestRefund} className='mt-4 space-y-4'>
                            <div>
                                <label className='block text-xs font-medium text-[var(--erp-muted)]'>Refund Category</label>
                                <select
                                    value={refundForm.refundCategory}
                                    onChange={(e) => setRefundForm({ ...refundForm, refundCategory: e.target.value })}
                                    className='mt-1 w-full rounded-lg border border-[var(--erp-line-strong)] px-3 py-2 text-sm'
                                >
                                    <option value='Tuition Excess'>Tuition Excess / Double Payment</option>
                                    <option value='Caution Deposit'>Caution Deposit / Security Clearance</option>
                                    <option value='Hostel Fee Adjustment'>Hostel Vacate / Room Fee Credit</option>
                                    <option value='Transport Cancellation'>Transport Cancellation</option>
                                    <option value='Activity Withdrawal'>Extracurricular Activity Fee</option>
                                </select>
                            </div>
                            <div>
                                <label className='block text-xs font-medium text-[var(--erp-muted)]'>Claim Amount (₹)</label>
                                <input
                                    type='number'
                                    required
                                    min='1'
                                    placeholder='e.g. 5000'
                                    value={refundForm.refundAmount}
                                    onChange={(e) => setRefundForm({ ...refundForm, refundAmount: e.target.value })}
                                    className='mt-1 w-full rounded-lg border border-[var(--erp-line-strong)] px-3 py-2 text-sm'
                                />
                            </div>
                            <div>
                                <label className='block text-xs font-medium text-[var(--erp-muted)]'>Reason / Justification</label>
                                <textarea
                                    required
                                    rows={2}
                                    placeholder='Specify why refund is requested and any transaction or clearance reference...'
                                    value={refundForm.reason}
                                    onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })}
                                    className='mt-1 w-full rounded-lg border border-[var(--erp-line-strong)] px-3 py-2 text-sm'
                                />
                            </div>
                            <div className='rounded-lg bg-[var(--erp-canvas)] p-3 space-y-2'>
                                <p className='text-xs font-semibold text-[var(--erp-ink)]'>Beneficiary Bank Account Details</p>
                                <div className='grid grid-cols-2 gap-2'>
                                    <div>
                                        <label className='block text-[11px] text-[var(--erp-muted)]'>Account Holder Name</label>
                                        <input
                                            type='text'
                                            placeholder={student?.name || 'Account Holder'}
                                            value={refundForm.accountHolder}
                                            onChange={(e) => setRefundForm({ ...refundForm, accountHolder: e.target.value })}
                                            className='mt-1 w-full rounded border border-[var(--erp-line-strong)] px-2 py-1.5 text-xs'
                                        />
                                    </div>
                                    <div>
                                        <label className='block text-[11px] text-[var(--erp-muted)]'>Bank Name</label>
                                        <input
                                            type='text'
                                            placeholder='e.g. HDFC Bank'
                                            value={refundForm.bankName}
                                            onChange={(e) => setRefundForm({ ...refundForm, bankName: e.target.value })}
                                            className='mt-1 w-full rounded border border-[var(--erp-line-strong)] px-2 py-1.5 text-xs'
                                        />
                                    </div>
                                    <div>
                                        <label className='block text-[11px] text-[var(--erp-muted)]'>Account Number</label>
                                        <input
                                            type='text'
                                            placeholder='Account No.'
                                            value={refundForm.accountNumber}
                                            onChange={(e) => setRefundForm({ ...refundForm, accountNumber: e.target.value })}
                                            className='mt-1 w-full rounded border border-[var(--erp-line-strong)] px-2 py-1.5 text-xs'
                                        />
                                    </div>
                                    <div>
                                        <label className='block text-[11px] text-[var(--erp-muted)]'>IFSC Code</label>
                                        <input
                                            type='text'
                                            placeholder='e.g. HDFC0001234'
                                            value={refundForm.ifscCode}
                                            onChange={(e) => setRefundForm({ ...refundForm, ifscCode: e.target.value.toUpperCase() })}
                                            className='mt-1 w-full rounded border border-[var(--erp-line-strong)] px-2 py-1.5 text-xs uppercase'
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className='flex justify-end gap-3 pt-2'>
                                <button
                                    type='button'
                                    onClick={() => setRefundModalOpen(false)}
                                    className='rounded-lg border border-[var(--erp-line-strong)] px-4 py-2 text-sm font-semibold text-[var(--erp-muted)] hover:bg-[var(--erp-canvas)]'
                                >
                                    Cancel
                                </button>
                                <button
                                    type='submit'
                                    disabled={submittingRefund}
                                    className='rounded-lg bg-[var(--erp-indigo)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50'
                                >
                                    {submittingRefund ? 'Submitting...' : 'Submit Request'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <RazorpayCheckoutModal
                isOpen={checkoutOpen}
                onClose={() => setCheckoutOpen(false)}
                amount={totalAmount}
                student={student}
                createIntent={createIntent}
                confirmPayment={confirmPayment}
                onPaid={() => {
                    setSelectedIds([])
                    setCheckoutOpen(false)
                    reloadFees()
                }}
            />
            <PaymentHistoryDrawer
                isOpen={historyOpen}
                onClose={() => setHistoryOpen(false)}
                receipts={studentReceipts}
                onViewReceipt={(row) => { setReceipt(row); setHistoryOpen(false) }}
            />
            <ReceiptDetailsDrawer
                isOpen={Boolean(receipt)}
                onClose={() => setReceipt(null)}
                receipt={receipt}
                student={student}
                onReprint={reprintReceipt}
                onSend={sendReceipt}
                onPrint={() => window.print()}
            />
        </section>
    )
}

export default FeesPayemnt
