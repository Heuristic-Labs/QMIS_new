import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AssignRoute = () => (
    <AdminDelegatedActionNotice
        title='Assign Student Transport Route'
        description='Student route assignments and transport billing sync are owned by Transport Manager.'
        ownerLabel='Non-Academic · Transport Manager'
        noticeTitle='Student transport assignment is handled in Transport Manager'
        noticeDescription='Admin Assigned Route List displays live assignments from /api/v1/transport/student-assignments. Use the Transport Manager role to assign or reassign routes.'
        backTo='/admin/transport/assigned-route-list'
        backLabel='Back to Assigned Route List'
    />
)

export default AssignRoute
