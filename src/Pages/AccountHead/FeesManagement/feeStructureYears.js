/** Compare `2026-27`, `2026-2027` and `2026 - 2027` as the same academic year. */
export const academicYearKey = (value) => {
    const text = String(value || '').trim()
    const match = text.match(/^(\d{4})\s*[-–/]\s*(\d{2}|\d{4})$/)
    if (!match) return text
    const start = Number(match[1])
    const end = match[2].length === 2 ? Math.floor(start / 100) * 100 + Number(match[2]) : Number(match[2])
    return `${start}-${end < start ? end + 100 : end}`
}

/** Academic years from the saved fee structures and the school's own years, newest first. */
export const buildFeeStructureYears = (feeStructures = [], adminYears = []) => {
    const labels = new Map()
    const add = (value) => {
        const label = String(value || '').trim()
        const key = academicYearKey(label)
        if (key && !labels.has(key)) labels.set(key, label)
    }
    feeStructures.forEach((row) => add(row?.academicYear))
    adminYears.forEach((year) => add(typeof year === 'string' ? year : year?.name))
    return [...labels.entries()]
        .sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true }))
        .map(([value, label]) => ({ value, label }))
}
