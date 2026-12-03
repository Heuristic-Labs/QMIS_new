import React, { useCallback } from 'react'
import AdminLiveDataList from '../../Components/AdminLiveDataList'
import { getIssuedBooks, hydrateLibraryFromApi } from '../../../Librarian/libraryData'

const COLUMNS = [
    { key: 'id', label: 'Loan ID' },
    { key: 'bookId', label: 'Book ID' },
    { key: 'bookTitle', label: 'Book Title' },
    { key: 'memberName', label: 'Borrower' },
    { key: 'memberType', label: 'Type' },
    { key: 'issuedDate', label: 'Issued Date' },
    { key: 'dueDate', label: 'Due Date' },
    { key: 'returnDate', label: 'Returned Date' },
    { key: 'status', label: 'Status' },
]

export default function IssuedBooks() {
    const loadRows = useCallback(async () => {
        await hydrateLibraryFromApi()
        return getIssuedBooks().map((row) => ({
            ...row,
            returnDate: row.returnDate || '—',
        }))
    }, [])

    return (
        <AdminLiveDataList
            title='Issued Book List'
            description='Live library circulation loans from PostgreSQL (managed via Librarian portal).'
            columns={COLUMNS}
            loadRows={loadRows}
            searchKeys={['id', 'bookId', 'bookTitle', 'memberName', 'admissionNumber', 'status']}
        />
    )
}
