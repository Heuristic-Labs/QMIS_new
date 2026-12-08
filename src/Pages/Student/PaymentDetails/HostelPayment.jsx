import React from 'react'
import { NavLink } from 'react-router-dom'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import { useActiveStudent } from '../../../context/ActiveStudentContext'

/**
 * Hostel fee page — no seeded invoices and no mock Pay Now.
 * Academic fee checkout (Razorpay /finance/my-fees) is the live payment path.
 */
const HostelPayment = () => {
    const { activeStudent, routePrefix } = useActiveStudent()
    const feesPath = `${routePrefix || '/student'}/payment/fees-payment`

    return (
        <section className='space-y-4'>
            <IntegrationNotice
                state='disconnected'
                title='Hostel fee Pay Now is not connected to the finance gateway'
                description='This screen no longer invents hostel invoices or records fake UPI payments. Use Academic Payment for live Razorpay checkout against /finance/my-fees, or ask Finance for a hostel fee structure on the ledger.'
            />
            <div className='bg-white rounded-2xl shadow-md p-6 space-y-3'>
                <h2 className='text-xl font-semibold text-black'>Hostel Payment Details</h2>
                <p className='text-sm text-[#667085]'>
                    {activeStudent?.name
                        ? `No live hostel instalments are shown here for ${activeStudent.name}.`
                        : 'No live hostel instalments are shown here.'}
                </p>
                <p className='text-sm text-[#667085]'>0 Record(s) Found — nothing is saved from this page after refresh.</p>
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

export default HostelPayment
