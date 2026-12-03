import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddLibrarian = () => (
    <AdminDelegatedActionNotice
        title='Add Librarian Account'
        description='Librarian accounts and employment profiles are managed through RBAC User Creation and HR Payroll.'
        ownerLabel='Admin · User Creation & HR'
        noticeTitle='Create librarian accounts in User Creation (PostgreSQL)'
        noticeDescription='Use Admin > RBAC > User Creation to create a staff user with the Librarian role instead of this legacy static form.'
        backTo='/admin/front-office/librarian-list'
        backLabel='Back to Librarian List'
        primaryTo='/admin/rbac/user-creation/add'
        primaryLabel='Open User Creation'
    />
)

export default AddLibrarian
