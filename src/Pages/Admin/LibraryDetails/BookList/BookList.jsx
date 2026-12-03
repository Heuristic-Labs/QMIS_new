import React, { useCallback } from 'react'
import AdminLiveDataList from '../../Components/AdminLiveDataList'
import { getCatalogBooks, hydrateLibraryFromApi } from '../../../Librarian/libraryData'

const COLUMNS = [
    { key: 'id', label: 'Book ID' },
    { key: 'title', label: 'Title' },
    { key: 'category', label: 'Category' },
    { key: 'author', label: 'Author' },
    { key: 'shelf', label: 'Shelf' },
    { key: 'totalCopies', label: 'Total Copies' },
    { key: 'availableCopies', label: 'Available' },
]

export default function BookList() {
    const loadRows = useCallback(async () => {
        await hydrateLibraryFromApi()
        return getCatalogBooks().map((row) => ({
            ...row,
            category: row.category || '—',
            author: row.author || '—',
            shelf: row.shelf || '—',
        }))
    }, [])

    return (
        <AdminLiveDataList
            title='Library Book List'
            description='Live library books collection (managed via Librarian portal).'
            columns={COLUMNS}
            loadRows={loadRows}
            searchKeys={['id', 'title', 'author', 'category', 'shelf']}
        />
    )
}
