import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddIssueBook = () => (
    <AdminDelegatedActionNotice
        title='Issue Library Book'
        description='Book circulation (issue, return, and fine assessment) is owned by the Librarian module.'
        ownerLabel='Non-Academic · Librarian Portal'
        noticeTitle='Circulation transactions are handled in the Librarian portal'
        noticeDescription='Admin Issued Books provides read-only oversight from /api/v1/library/issues. Book issues and returns are recorded by the Librarian.'
        backTo='/admin/library-details/issued-book'
        backLabel='Back to Issued Books'
    />
)

export default AddIssueBook
