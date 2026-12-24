/** CSV export with spreadsheet formula-injection protection. */

const FORMULA_PREFIX = /^[=+\-@\t\r]/

export const csvCell = (value) => {
    let text = String(value ?? '')
    if (FORMULA_PREFIX.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
}

export const downloadAuthorizedCsv = (filename, rows, columns) => {
    if (!Array.isArray(rows) || rows.length === 0) return false
    const keys = columns?.length ? columns : Object.keys(rows[0])
    const header = keys.map((key) => csvCell(typeof key === 'string' ? key : key.label || key.key)).join(',')
    const body = rows.map((row) => keys.map((key) => {
        const field = typeof key === 'string' ? key : key.key
        return csvCell(row?.[field])
    }).join(','))
    const blob = new Blob([[header, ...body].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
    link.click()
    URL.revokeObjectURL(url)
    return true
}

const spreadsheetSafe = (value) => {
    let text = String(value ?? '')
    if (FORMULA_PREFIX.test(text)) text = `'${text}`
    return text
}

export const downloadAuthorizedExcel = async (filename, rows, columns) => {
    if (!Array.isArray(rows) || rows.length === 0) return false
    const XLSX = await import('xlsx')
    const keys = columns?.length ? columns : Object.keys(rows[0])
    const header = keys.map((key) => (typeof key === 'string' ? key : key.label || key.key))
    const body = rows.map((row) => keys.map((key) => {
        const field = typeof key === 'string' ? key : key.key
        return spreadsheetSafe(row?.[field])
    }))
    const sheet = XLSX.utils.aoa_to_sheet([header, ...body])
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, sheet, 'Report')
    XLSX.writeFile(book, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`)
    return true
}
