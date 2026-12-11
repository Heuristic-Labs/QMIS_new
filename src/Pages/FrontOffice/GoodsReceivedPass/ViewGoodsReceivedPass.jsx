import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { frontOfficeApiOn } from '../frontOfficeStore'
import SignatorySection from './Components/SignatorySection'
import {
    calculateTotalItems,
    formatDisplayTime,
    getGoodsReceivedPassById,
    hydrateGoodsReceivedPassesFromApi,
    statusBadgeColor,
} from './goodsReceivedPassData'

const ViewGoodsReceivedPass = () => {
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const api = frontOfficeApiOn()
    const [record, setRecord] = useState(() => (api ? null : getGoodsReceivedPassById(id)))
    const [loading, setLoading] = useState(() => api)

    useEffect(() => {
        if (!api) return undefined
        let cancelled = false
        hydrateGoodsReceivedPassesFromApi()
            .then(() => {
                if (!cancelled) setRecord(getGoodsReceivedPassById(id))
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [api, id])

    useEffect(() => {
        if (searchParams.get('print') === '1' && record) {
            window.print()
        }
    }, [searchParams, record])

    if (loading) {
        return (
            <section>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Loading goods received pass…
                </div>
            </section>
        )
    }

    if (!record) {
        return (
            <section>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Goods received pass not found.
                </div>
            </section>
        )
    }

    const totalItems = calculateTotalItems(record.materials)

    return (
        <section className='space-y-6 print:space-y-4'>
            <div className='flex flex-wrap items-center gap-3 print:hidden'>
                <button type='button' onClick={() => navigate('/front-office/goods-received-pass-list')} className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'>
                    <ArrowLeft size={18} />
                    Back to list
                </button>
                <button type='button' onClick={() => window.print()} className='inline-flex items-center gap-2 text-sm text-white bg-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:opacity-90 transition-colors cursor-pointer'>
                    <Printer size={18} />
                    Print
                </button>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 sm:p-6'>
                <div className='flex flex-wrap items-start justify-between gap-3 mb-6'>
                    <div>
                        <h2 className='text-xl font-semibold text-black'>Goods Received Note</h2>
                        <p className='text-sm text-[#667085] mt-1'>G.R. No. {record.grNo}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-semibold ${statusBadgeColor[record.status] ?? statusBadgeColor.Pending}`}>
                        {record.status}
                    </span>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm'>
                    <div><p className='text-[#808080]'>Payment Type</p><p className='font-medium text-[#1E1E1E]'>{record.paymentType}</p></div>
                    <div><p className='text-[#808080]'>Date</p><p className='font-medium text-[#1E1E1E]'>{record.date}</p></div>
                    <div><p className='text-[#808080]'>Time</p><p className='font-medium text-[#1E1E1E]'>{formatDisplayTime(record.time, record.timePeriod)}</p></div>
                    <div><p className='text-[#808080]'>Supplier</p><p className='font-medium text-[#1E1E1E]'>{record.supplierName}</p></div>
                    <div><p className='text-[#808080]'>Bill No.</p><p className='font-medium text-[#1E1E1E]'>{record.billNo}</p></div>
                    <div><p className='text-[#808080]'>Bill Date</p><p className='font-medium text-[#1E1E1E]'>{record.billDate}</p></div>
                    <div><p className='text-[#808080]'>Total Items</p><p className='font-medium text-[#1E1E1E]'>{totalItems}</p></div>
                    <div><p className='text-[#808080]'>Created By</p><p className='font-medium text-[#1E1E1E]'>{record.createdBy || '—'}</p></div>
                </div>

                <div className='mt-6 overflow-x-auto'>
                    <table className='w-full text-sm text-left'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                <th className='px-2 py-3 text-[#0C1E5B] font-medium uppercase'>#</th>
                                <th className='px-2 py-3 text-[#0C1E5B] font-medium uppercase'>Description</th>
                                <th className='px-2 py-3 text-[#0C1E5B] font-medium uppercase'>Qty</th>
                                <th className='px-2 py-3 text-[#0C1E5B] font-medium uppercase'>LP No.</th>
                                <th className='px-2 py-3 text-[#0C1E5B] font-medium uppercase'>Remarks</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(record.materials || []).map((row, index) => (
                                <tr key={row.id || index} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-3'>{index + 1}</td>
                                    <td className='px-2 py-3'>{row.description}</td>
                                    <td className='px-2 py-3'>{row.quantity}</td>
                                    <td className='px-2 py-3'>{row.lpNo || '—'}</td>
                                    <td className='px-2 py-3'>{row.remarks || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className='mt-6'>
                    <SignatorySection signatories={record.signatories} readOnly />
                </div>
            </div>
        </section>
    )
}

export default ViewGoodsReceivedPass
