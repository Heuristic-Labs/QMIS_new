import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddVehicleDetails = () => (
    <AdminDelegatedActionNotice
        title='Add Transport Vehicle'
        description='Fleet registration, insurance expiry, and maintenance records are owned by Transport Manager.'
        ownerLabel='Non-Academic · Transport Manager'
        noticeTitle='Fleet writes are performed in the Transport Manager portal'
        noticeDescription='Admin Vehicle Details displays live fleet rows from /api/v1/transport/vehicles. Use the Transport Manager role to register or edit vehicles.'
        backTo='/admin/transport/vehicle-details'
        backLabel='Back to Vehicle Details'
    />
)

export default AddVehicleDetails
