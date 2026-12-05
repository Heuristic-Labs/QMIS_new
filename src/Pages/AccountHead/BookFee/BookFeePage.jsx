import React, { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { PageHeader } from '../../../Common/ui'
import { useFinance } from '../financeDomain/FinanceContext'

const emptyRow = () => ({
    id: `BF-${Date.now()}`,
    student: '',
    academicYear: '2026-27',
    vendor: '',
    book: '',
    quantity: 1,
    unitCost: 0,
    assignedFee: 0,
})

const BookFeePage = () => {
    const { bookFeeBreakup = [], setBookFeeBreakup, financePersistence } = useFinance()
    const [draft, setDraft] = useState(emptyRow)
    const apiLive = Boolean(financePersistence?.apiEnabled)

    const rows = useMemo(
        () => (bookFeeBreakup || []).map((row) => ({
            ...row,
            total: Number(row.quantity || 0) * Number(row.unitCost || 0),
        })),
        [bookFeeBreakup],
    )
    const total = rows.reduce((sum, row) => sum + row.total, 0)

    const addRow = (event) => {
        event.preventDefault()
        if (!draft.student.trim() || !draft.book.trim()) {
            toast.error('Student and book title are required.')
            return
        }
        setBookFeeBreakup((prev) => [{
            ...draft,
            student: draft.student.trim(),
            vendor: draft.vendor.trim(),
            book: draft.book.trim(),
            quantity: Number(draft.quantity) || 0,
            unitCost: Number(draft.unitCost) || 0,
            assignedFee: Number(draft.assignedFee) || 0,
        }, ...(prev || [])])
        setDraft(emptyRow())
        toast.success(apiLive ? 'Book-fee line queued for Finance server save.' : 'Book-fee line added locally.')
    }

    const removeRow = (id) => {
        setBookFeeBreakup((prev) => (prev || []).filter((row) => row.id !== id))
    }

    return (
        <section className='space-y-4'>
            <PageHeader title='Book fee breakup' />

            <form onSubmit={addRow} className='bg-white rounded-2xl shadow-md p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
                <label className='text-sm font-semibold'>Student
                    <input value={draft.student} onChange={(e) => setDraft((d) => ({ ...d, student: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Academic year
                    <input value={draft.academicYear} onChange={(e) => setDraft((d) => ({ ...d, academicYear: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Vendor
                    <input value={draft.vendor} onChange={(e) => setDraft((d) => ({ ...d, vendor: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Book
                    <input value={draft.book} onChange={(e) => setDraft((d) => ({ ...d, book: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Qty
                    <input type='number' min='0' value={draft.quantity} onChange={(e) => setDraft((d) => ({ ...d, quantity: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Unit cost
                    <input type='number' min='0' value={draft.unitCost} onChange={(e) => setDraft((d) => ({ ...d, unitCost: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <label className='text-sm font-semibold'>Assigned fee
                    <input type='number' min='0' value={draft.assignedFee} onChange={(e) => setDraft((d) => ({ ...d, assignedFee: e.target.value }))} className='mt-1 w-full border border-[#D9D9D9] rounded-md px-2 py-1.5 text-sm' />
                </label>
                <div className='flex items-end'>
                    <button type='submit' className='inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#515DEF] px-4 text-sm font-semibold text-white'>
                        <Plus size={16} /> Add line
                    </button>
                </div>
            </form>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <p className='text-sm text-[#667085] mb-4'>Line total ₹{total.toLocaleString('en-IN')}. Assigned fee on the first student row is ₹{rows[0]?.assignedFee || 0}.</p>
                <table className='w-full text-sm'>
                    <thead className='text-xs bg-[#EDEEF5]'>
                        <tr>{['Student', 'Year', 'Vendor', 'Book', 'Qty', 'Unit', 'Line total', ''].map((label) => (
                            <th key={label || 'x'} className='px-2 py-3 text-left'>{label}</th>
                        ))}</tr>
                    </thead>
                    <tbody>
                        {rows.length === 0 && (
                            <tr><td colSpan={8} className='px-2 py-6 text-center text-[#667085]'>No book-fee lines yet. Add vendor lines above.</td></tr>
                        )}
                        {rows.map((row) => (
                            <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                <td className='px-2 py-3'>{row.student}</td>
                                <td className='px-2 py-3'>{row.academicYear}</td>
                                <td className='px-2 py-3'>{row.vendor}</td>
                                <td className='px-2 py-3'>{row.book}</td>
                                <td className='px-2 py-3'>{row.quantity}</td>
                                <td className='px-2 py-3'>{row.unitCost}</td>
                                <td className='px-2 py-3'>{row.total}</td>
                                <td className='px-2 py-3'>
                                    <button type='button' onClick={() => removeRow(row.id)} className='text-[#B42318] inline-flex items-center gap-1 text-xs font-semibold'>
                                        <Trash2 size={14} /> Remove
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
    )
}

export default BookFeePage
