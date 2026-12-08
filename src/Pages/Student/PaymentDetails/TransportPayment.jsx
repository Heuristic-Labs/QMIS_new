import React from 'react'
import { NavLink } from 'react-router-dom'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import { useActiveStudent } from '../../../context/ActiveStudentContext'

/**
 * Transport fee page — static demo table removed.
 * Live dues and Razorpay checkout live under Academic Payment (/finance/my-fees).
 */
const TransportPayment = () => {
    const { activeStudent, routePrefix } = useActiveStudent()
    const feesPath = `${routePrefix || '/student'}/payment/fees-payment`

    return (
        <section className='space-y-4'>
            <IntegrationNotice
                state='disconnected'
                title='Transport payment list is not a live finance screen'
                description='The old static Route / ₹5,000 Paid table was removed so parents cannot mistake demo rows for cleared dues. Pay transport lines through Academic Payment when they appear on the server fee ledger.'
            />
            <div className='bg-white rounded-2xl shadow-md p-6 space-y-3'>
                <h2 className='text-xl font-semibold text-black'>Transport Payment</h2>
                <p className='text-sm text-[#667085]'>
                    {activeStudent?.name
                        ? `No transport fee rows are loaded here for ${activeStudent.name}.`
                        : 'No transport fee rows are loaded here.'}
                </p>
                <NavLink
                    to={feesPath}
                    className='inline-flex text-sm font-semibold text-[#515DEF] hover:underline'
                >
                    Open Academic Fee Payment
                </NavLink>
            </div>
        </section>
    )
}

export default TransportPayment
