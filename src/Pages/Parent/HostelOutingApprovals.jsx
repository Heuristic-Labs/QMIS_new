import { useEffect, useState } from 'react'
import { decideHostelGatePassApproval, fetchParentHostelGatePasses } from '../FrontOffice/HostelGatePass/hostelGatePassData'

const HostelOutingApprovals = () => {
    const [rows, setRows] = useState([])
    const [error, setError] = useState('')
    const [remark, setRemark] = useState('')
    const [savingId, setSavingId] = useState('')

    const reload = async () => {
        const list = await fetchParentHostelGatePasses()
        setRows(list)
    }

    useEffect(() => {
        let cancelled = false
        reload()
            .catch((err) => {
                if (!cancelled) setError(err?.message || 'Outing requests could not be loaded.')
            })
        return () => { cancelled = true }
    }, [])

    const decide = async (id, status) => {
        setSavingId(id)
        setError('')
        const result = await decideHostelGatePassApproval(id, { actor: 'parent', status, remark })
        setSavingId('')
        if (!result.success) {
            setError(result.message || 'The decision was not saved.')
            return
        }
        setRemark('')
        await reload()
    }

    return (
        <section className='bg-white rounded-2xl shadow-md p-4 space-y-4'>
            <h2 className='text-xl font-semibold text-black'>Hostel outing approvals</h2>
            <p className='text-sm text-[#667085]'>Only outings for your own children are listed. The decision stays after refresh.</p>
            {error && <p role='alert' className='text-sm text-rose-700'>{error}</p>}
            <input
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                placeholder='Remark'
                className='text-sm border border-[#D9D9D9] rounded-md px-2 py-2 w-full max-w-md'
            />
            {rows.length === 0 && <p className='text-sm text-[#667085]'>No hostel outings are waiting.</p>}
            <ul className='space-y-3'>
                {rows.map((row) => (
                    <li key={row.id} className='border border-[#E4E7EC] rounded-lg p-3 text-sm'>
                        <p className='font-medium text-[#1E1E1E]'>{row.gatePassId || row.id} · {row.studentName}</p>
                        <p className='text-[#667085]'>{row.reason} · Parent {row.parentApproval || row.approvalStatus || 'Pending'}</p>
                        {(row.parentApproval || row.approvalStatus || 'Pending') === 'Pending' && (
                            <div className='flex gap-2 mt-2'>
                                <button type='button' disabled={savingId === row.id} onClick={() => decide(row.id, 'Approved')} className='bg-[#515DEF] text-white px-3 py-1.5 rounded-md cursor-pointer'>Approve</button>
                                <button type='button' disabled={savingId === row.id} onClick={() => decide(row.id, 'Rejected')} className='border border-rose-600 text-rose-700 px-3 py-1.5 rounded-md cursor-pointer'>Reject</button>
                            </div>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}

export default HostelOutingApprovals
