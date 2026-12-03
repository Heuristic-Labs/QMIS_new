import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddTeacher = () => (
    <AdminDelegatedActionNotice
        title='Add Teacher Account'
        description='Teacher onboarding and login accounts are managed centrally via Admin User Creation & HR Payroll.'
        ownerLabel='Admin · User Creation & HR'
        noticeTitle='Create teacher accounts in User Creation (PostgreSQL)'
        noticeDescription='Use Admin > RBAC > User Creation to provision a staff login and employee code, then assign classes in Teacher Allocation.'
        backTo='/admin/front-office/teachers-list'
        backLabel='Back to Teachers List'
        primaryTo='/admin/rbac/user-creation/add'
        primaryLabel='Open User Creation'
    />
)

export default AddTeacher
