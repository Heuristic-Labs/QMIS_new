import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddClassFeeDetails = () => (
    <AdminDelegatedActionNotice
        title='Configure Class Fee Structure'
        description='Fee structures, installments, concessions, and invoices are owned by Finance / Account Head.'
        ownerLabel='Finance · Account Head Portal'
        noticeTitle='Fee configuration is handled in Finance / Account Head'
        noticeDescription='Admin Class Fee Details provides read-only fee oversight. Account Head manages class fee slabs, billing cycles, and student fee ledgers.'
        backTo='/admin/student/class-fee-details'
        backLabel='Back to Class Fee Details'
    />
)

export default AddClassFeeDetails
