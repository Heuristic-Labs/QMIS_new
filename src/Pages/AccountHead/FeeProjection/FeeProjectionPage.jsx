import React, { useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { PageHeader } from '../../../Common/ui'
import { useFinance } from '../financeDomain/FinanceContext'
import { DEFAULT_ACADEMIC_YEAR } from '../financeDomain/financeConstants'

const projectFee = (currentFee, increasePct) => {
    const current = Number(currentFee) || 0
    const increase = Number(increasePct) || 0
    return current + current * (increase / 100)
}

const FeeProjectionPage = () => {
    const { feeStructures = [], feeProjections = [], setFeeProjections, financePersistence } = useFinance()
    const apiLive = Boolean(financePersistence?.apiEnabled)
    const stored = feeProjections[0] || null

    const baselineFee = useMemo(() => {
        if (stored?.currentFee) return Number(stored.currentFee) || 0
        const amounts = (feeStructures || []).flatMap((structure) => (
            (structure.components || structure.heads || []).map((head) => Number(head.amount || head.value || 0))
        ))
        const fromStructures = amounts.reduce((sum, value) => sum + (Number.isFinite(value) ? value : 0), 0)
        return fromStructures || 85000
    }, [feeStructures, stored])

    const [increase, setIncrease] = useState(stored?.increasePct ?? 5)
    const projected = projectFee(baselineFee, increase)
    const nextYear = stored?.academicYear || '2027-28'

    const applyProjection = () => {
        const record = {
            id: stored?.id || `FP-${Date.now()}`,
            academicYear: nextYear,
            increasePct: Number(increase) || 0,
            currentFee: baselineFee,
            projected,
            applied: true,
            baseAcademicYear: DEFAULT_ACADEMIC_YEAR,
            updatedAt: new Date().toISOString(),
        }
        setFeeProjections([record])
        toast.success(apiLive
            ? `${nextYear} fee projection saved to the Finance server.`
            : `${nextYear} fee projection stored locally.`)
    }

    return (
        <section className='space-y-4'>
            <PageHeader title='Next-year fee projection' />

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h3 className='text-lg font-semibold'>Next-year fee projection</h3>
                <p className='text-sm text-[#667085] mt-1'>
                    Current fee baseline ₹{baselineFee.toLocaleString('en-IN')}. Projected = current + current × increase %.
                </p>
                <div className='flex flex-wrap gap-3 items-end mt-3'>
                    <label className='text-sm'>Increase %
                        <input
                            type='number'
                            value={increase}
                            onChange={(event) => setIncrease(event.target.value)}
                            className='mt-1 w-28 border border-[#D9D9D9] rounded-md px-2 py-1.5 block'
                        />
                    </label>
                    <p className='text-sm'>Preview: <strong>₹{projected.toFixed(0)}</strong></p>
                    <button
                        type='button'
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md cursor-pointer'
                        onClick={applyProjection}
                    >
                        Apply to {nextYear}
                    </button>
                </div>
                {stored?.applied && (
                    <p className='text-sm text-[#4CAF50] mt-2'>
                        A {stored.academicYear} projection of ₹{Number(stored.projected || 0).toLocaleString('en-IN')} is stored.
                        It does not delete the current year fee structure.
                    </p>
                )}
            </div>
        </section>
    )
}

export default FeeProjectionPage
