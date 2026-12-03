import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddDriverList = () => (
    <AdminDelegatedActionNotice
        title='Add Driver Account'
        description='Driver profiles, licenses, and accounts are managed in Transport Manager & RBAC User Creation.'
        ownerLabel='Admin · Transport & RBAC'
        noticeTitle='Driver creation is handled in Transport & RBAC'
        noticeDescription='Provision driver logins via Admin > RBAC > User Creation and manage driver licensing and vehicle assignments in the Transport Manager portal.'
        backTo='/admin/front-office/driver-list'
        backLabel='Back to Driver List'
        primaryTo='/admin/rbac/user-creation/add'
        primaryLabel='Open User Creation'
    />
)

export default AddDriverList
