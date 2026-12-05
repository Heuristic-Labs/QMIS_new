import React, { useMemo } from 'react'
import { BookOpen, Users } from 'lucide-react'
import { formatCurrency, formatDisplayDate, sameAcademicYear } from '../../financeDomain/financeHelpers'

const Field = ({ label, value }) => (
    <div>
        <p className='text-[11px] uppercase tracking-wide text-[#808080]'>{label}</p>
        <p className='text-sm font-medium text-[#1E1E1E] mt-0.5'>{value || '—'}</p>
    </div>
)

const resolveBookFee = ({ student, bookFeeBreakup = [], installments = [], academicYear }) => {
    const name = String(student?.name || '').trim().toLowerCase()
    const admission = String(student?.admissionNo || '').trim().toLowerCase()
    const fromBreakup = (bookFeeBreakup || []).filter((row) => {
        const who = String(row.student || '').trim().toLowerCase()
        if (!who) return false
        const matchesStudent = who === name || who === admission || who.includes(name) || (admission && who.includes(admission))
        if (!matchesStudent) return false
        if (academicYear && row.academicYear && !sameAcademicYear(row.academicYear, academicYear)) return false
        return true
    })
    if (fromBreakup.length) {
        const amount = fromBreakup.reduce(
            (sum, row) => sum + (Number(row.assignedFee) || (Number(row.quantity) || 0) * (Number(row.unitCost) || 0) || 0),
            0,
        )
        const first = fromBreakup[0]
        return {
            amount,
            vendor: first.vendor || '',
            kit: fromBreakup.map((row) => row.book).filter(Boolean).join(', ') || 'Book kit',
            source: 'breakup',
        }
    }

    const bookRows = (installments || []).filter((row) => {
        const category = String(row.feeCategoryId || '').toUpperCase()
        const head = String(row.feeHead || '').toLowerCase()
        return category === 'CAT-BOOKS' || head.includes('book')
    })
    if (bookRows.length) {
        const amount = bookRows.reduce((sum, row) => sum + (Number(row.netAmount) || Number(row.feeAmount) || 0), 0)
        return {
            amount,
            vendor: '',
            kit: `${student.className || 'Class'} books fee (${bookRows.length} instalment${bookRows.length === 1 ? '' : 's'})`,
            source: 'ledger',
        }
    }
    return null
}

const StudentFeeProfile = ({
    student,
    siblings = [],
    onViewSiblings,
    summary = null,
    installments = [],
    bookFeeBreakup = [],
    academicYear = '',
}) => {
    const bookFee = useMemo(
        () => (student ? resolveBookFee({ student, bookFeeBreakup, installments, academicYear }) : null),
        [student, bookFeeBreakup, installments, academicYear],
    )

    if (!student) return null

    const classSection = [student.className, student.section].filter(Boolean).join('-') || '—'
    const roll = student.rollNo || student.rollNumber || ''

    return (
        <div className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
            <div className='flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4'>
                <div>
                    <h3 className='text-lg font-semibold text-[#1E1E1E]'>{student.name}</h3>
                    <p className='text-sm text-[#667085] mt-0.5'>
                        {classSection} · {student.academicYear || academicYear || '—'}
                    </p>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                    {summary && (
                        <div className='rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-right'>
                            <p className='text-[10px] uppercase font-semibold text-amber-800'>Year outstanding</p>
                            <p className='text-base font-bold text-amber-900'>{formatCurrency(summary.outstanding)}</p>
                        </div>
                    )}
                    {siblings.length > 0 && (
                        <button
                            type='button'
                            onClick={onViewSiblings}
                            className='inline-flex items-center gap-2 text-sm font-medium text-[#515DEF] border border-[#515DEF] px-4 py-2 rounded-md hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                        >
                            <Users size={16} />
                            View Sibling Fees
                        </button>
                    )}
                </div>
            </div>

            <div className='grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4'>
                <Field label='Admission No.' value={student.admissionNo} />
                <Field label='Roll No.' value={roll || '—'} />
                <Field label='Class / Section' value={classSection} />
                <Field label='Academic Year' value={student.academicYear || academicYear || '—'} />
                <Field label='Date of Birth' value={formatDisplayDate(student.dateOfBirth)} />
                <Field label='Blood Group' value={student.bloodGroup} />
                <Field label='Father Name' value={student.fatherName} />
                <Field label='Mother Name' value={student.motherName} />
                <Field label='Primary Phone' value={student.phone} />
                <Field label='Sibling Information' value={siblings.length ? siblings.map((item) => item.name).join(', ') : '—'} />
            </div>

            {bookFee ? (
                <div className='rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3'>
                    <div className='flex items-start gap-2.5'>
                        <span className='rounded-lg bg-indigo-100 p-2 text-indigo-700 mt-0.5'>
                            <BookOpen size={18} />
                        </span>
                        <div>
                            <p className='text-xs font-bold text-indigo-950 uppercase tracking-wide'>
                                Book fee
                            </p>
                            <p className='text-xs text-indigo-800 mt-0.5 font-medium'>
                                {bookFee.kit}
                            </p>
                            {bookFee.vendor ? (
                                <p className='text-[11px] text-slate-500 mt-0.5'>
                                    Vendor: <span className='font-semibold text-slate-700'>{bookFee.vendor}</span>
                                </p>
                            ) : (
                                <p className='text-[11px] text-slate-500 mt-0.5'>
                                    {bookFee.source === 'ledger'
                                        ? 'From fee structure installments'
                                        : 'From book fee breakup'}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className='flex items-center gap-3 self-end md:self-center'>
                        <div className='text-right'>
                            <span className='text-[10px] text-slate-500 uppercase block font-semibold'>Book Fee</span>
                            <span className='text-base font-bold text-indigo-700'>{formatCurrency(bookFee.amount)}</span>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    )
}

export default StudentFeeProfile
