import React from 'react'
import AdminDelegatedActionNotice from '../../Components/AdminDelegatedActionNotice'

const AddBooks = () => (
    <AdminDelegatedActionNotice
        title='Add Library Book'
        description='Library catalog management is owned by the Librarian module.'
        ownerLabel='Non-Academic · Librarian Portal'
        noticeTitle='Catalog updates are performed in the Librarian portal'
        noticeDescription='Admin Library Book List displays live catalog data from /api/v1/library/books. Sign in as Librarian to add or edit library catalog holdings.'
        backTo='/admin/library-details/book-list'
        backLabel='Back to Book List'
    />
)

export default AddBooks
