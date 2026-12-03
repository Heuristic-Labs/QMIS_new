import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddRouteDetails = () => (
    <AdminDelegatedActionNotice
        title='Add Transport Route'
        description='Route creation, stops, and fee schedules are owned by Transport Manager.'
        ownerLabel='Non-Academic · Transport Manager'
        noticeTitle='Route writes are performed in the Transport Manager portal'
        noticeDescription='Admin Route Details displays live routes from /api/v1/transport/routes. Use the Transport Manager role to create or modify routes and stops.'
        backTo='/admin/transport/route-details'
        backLabel='Back to Route Details'
    />
)

export default AddRouteDetails
