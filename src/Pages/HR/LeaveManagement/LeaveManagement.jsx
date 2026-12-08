'use no memo'
import React, { useMemo, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import { DataTable } from '../../../Common/ui'
import { EMPLOYEE_CATEGORIES } from '../domain/hrStatus'
import { getLeaveBundle, nextId, saveLeaveBundle } from '../domain/hrStore'
import { Modal, PageIntro, PrimaryButton, Select, TableWrap, inputClass } from '../components/HrUi'
import { useHrTick } from '../components/hrUiState'

const LeaveManagement = () => {
    const policiesMode = useLocation().pathname.includes('policies')
    const tick = useHrTick()
    const bundle = useMemo(() => {
        void tick
        return getLeaveBundle()
    }, [tick])
    const [form, setForm] = useState(null)

    // Request approve/reject lives on the leave API pages — this screen kept inventing local decisions.
    if (!policiesMode) {
        return <Navigate to="/hr/leave-request/received" replace />
    }

    const savePolicy = (event) => {
        event.preventDefault()
        if (!form.name || !(Number(form.entitlement) >= 0)) return toast.error('Policy name and entitlement are required.')
        const policies = [{ ...form, id: nextId('POL', bundle.policies), entitlement: Number(form.entitlement), maxConsecutive: Number(form.maxConsecutive) || 1, carryForward: form.carryForward === true || form.carryForward === 'true', paid: true, approvalRequired: true, active: true }, ...getLeaveBundle().policies]
        saveLeaveBundle({ ...getLeaveBundle(), policies })
        toast.success('Leave policy saved.')
        setForm(null)
    }

    const policyRows = bundle.policies.map((row) => {
        const entitlement = Number(row.entitlement || 0)
        const term = Math.floor(entitlement / 3)
        const used = bundle.requests.filter((item) => item.leaveType === row.leaveType && item.status === 'Approved').reduce((sum, item) => sum + (Number(item.days) || 0), 0)
        return { ...row, entitlement, termAllocation: `${term} / ${term} / ${entitlement - (term * 2)}`, used, balance: Math.max(0, entitlement - used) }
    })
    const policyColumns = [
        { key: 'name', label: 'Policy', required: true },
        { key: 'category', label: 'Category' },
        { key: 'leaveType', label: 'Type', required: true },
        { key: 'entitlement', label: 'Year entitlement' },
        { key: 'termAllocation', label: 'Term 1 / 2 / 3' },
        { key: 'used', label: 'Used' },
        { key: 'balance', label: 'Balance' },
        { key: 'carryForward', label: 'Carry forward', render: (row) => row.carryForward ? 'Yes' : 'No' },
        { key: 'maxConsecutive', label: 'Max days' },
    ]

    return (
        <section>
            <PageIntro text='Leave policies define entitlements for HR. Staff leave approvals run on the live leave queue.'>
                <Link to="/hr/leave-request/received" className="inline-flex min-h-10 items-center rounded-lg border border-[#515DEF] px-4 text-sm font-semibold text-[#515DEF]">
                    Open leave approvals
                </Link>
            </PageIntro>
            <TableWrap title='Leave Policies' action={<PrimaryButton onClick={() => setForm({ name: '', category: 'Academics', leaveType: 'Casual Leave', entitlement: 12, maxConsecutive: 3, carryForward: false })}>Add Policy</PrimaryButton>}>
                <DataTable caption='Leave policy register' rows={policyRows} columns={policyColumns} rowKey='id' emptyTitle='No leave policies configured' emptyDescription='Create a policy to define entitlement and carry-forward rules.' />
            </TableWrap>
            {form && (
                <Modal title='Leave policy' onClose={() => setForm(null)}>
                    <form onSubmit={savePolicy} className='grid gap-3'>
                        <input className={inputClass} placeholder='Policy name' value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                        <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                            {[...new Set(['Academics', 'Admin', 'Support / Operations', ...EMPLOYEE_CATEGORIES])].map((item) => (
                                <option key={item}>{item}</option>
                            ))}
                        </select>
                        <input className={inputClass} placeholder='Leave type' value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })} />
                        <input className={inputClass} type='number' placeholder='Entitlement' value={form.entitlement} onChange={(e) => setForm({ ...form, entitlement: e.target.value })} />
                        <input className={inputClass} type='number' placeholder='Max consecutive' value={form.maxConsecutive} onChange={(e) => setForm({ ...form, maxConsecutive: e.target.value })} />
                        <Select label='Carry forward' value={String(form.carryForward)} onChange={(e) => setForm({ ...form, carryForward: e.target.value })} options={['true', 'false']} />
                        <PrimaryButton type='submit'>Save</PrimaryButton>
                    </form>
                </Modal>
            )}
        </section>
    )
}

export default LeaveManagement
