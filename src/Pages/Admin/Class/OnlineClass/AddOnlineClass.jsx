import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddOnlineClass = () => (
    <AdminDelegatedActionNotice
        title='Schedule Online Class'
        description='Online class sessions are created and managed by Teachers and Coordinators.'
        ownerLabel='Academic · Teacher / Coordinator'
        noticeTitle='Online class creation is handled in Teacher & Coordinator portals'
        noticeDescription='Admin Online Classes displays live sessions from /api/v1/academics/online-classes. Teachers and Academic Coordinators schedule new sessions from their Online Class workspace.'
        backTo='/admin/class/online-class'
        backLabel='Back to Online Class List'
    />
)

export default AddOnlineClass
