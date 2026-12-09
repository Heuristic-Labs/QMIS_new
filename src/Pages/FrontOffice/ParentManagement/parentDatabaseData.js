import mo_user from '../../../assets/images/no-profile.png'

/**
 * Front Office Parent Database — one row per enrolled student (guardian from admission).
 * Live rows come from GET /parents via listStaffParentsApi; never invent demo parents.
 */

let _parentsMemory = []

export const PARENTS_LIST = []

export const mapStaffParentApiRowToListRow = (row) => {
    const studentId = String(row?.studentId || row?.id || '').trim()
    const parentUserId = row?.parentUserId ? String(row.parentUserId) : null
    return {
        id: studentId,
        parentId: parentUserId || studentId,
        profileImage: mo_user,
        parentName: row?.parentName || '—',
        gender: row?.gender || '—',
        email: row?.parentEmail || row?.email || '—',
        mobileNumber: row?.mobileNumber || '—',
        studentId,
        studentName: row?.studentName || '—',
        admissionNumber: row?.admissionNumber || '—',
        className: row?.className || '',
        section: row?.section || '',
        relation: row?.relation || 'Guardian',
        parentUserId,
    }
}

/** Map GET /students/{id} detail into the View Parent layout (guardian + linked student). */
export const mapStudentDetailToParentDetail = (row) => {
    if (!row) return null
    const snap = row.admissionSnapshot || {}
    const father = snap.fatherName || row.fatherName || ''
    const mother = snap.motherName || row.motherName || ''
    const parentName = father || mother || row.parentName || '—'
    const relation = father ? 'Father' : mother ? 'Mother' : 'Guardian'
    return {
        id: String(row.id),
        parentId: row.parentUserId || String(row.id),
        parentUserId: row.parentUserId || null,
        studentId: String(row.id),
        profileImage: mo_user,
        parentName,
        gender: '—',
        relation,
        occupation: snap.fatherOccupation || snap.motherOccupation || row.parentOccupation || '—',
        yearlyIncome: snap.fatherIncome || snap.motherIncome || '—',
        address: {
            address: snap.parentAddress || snap.address || row.address || '—',
            country: snap.parentCountry || snap.country || row.country || '—',
            state: snap.parentState || snap.state || row.state || '—',
            city: snap.parentCity || snap.city || row.city || '—',
            zipCode: snap.parentZipCode || snap.zipCode || '—',
        },
        contact: {
            mobileNumber: snap.parentMobileNumber || row.parentContact || snap.mobileNumber || row.mobileNumber || '—',
            alternativeNumber: snap.parentAltMobileNumber || snap.altMobileNumber || '—',
            email: snap.parentEmail || row.parentEmail || snap.email || row.email || '—',
        },
        student: {
            name: row.name || [row.firstName, row.lastName].filter(Boolean).join(' ') || '—',
            admissionNumber: row.admissionNumber || snap.admissionNumber || '—',
            class: row.className || snap.className || '—',
            section: row.section ? `Section ${row.section}` : '—',
        },
        email: snap.parentEmail || row.parentEmail || '—',
        mobileNumber: snap.parentMobileNumber || row.parentContact || '—',
        studentName: row.name || '—',
        admissionNumber: row.admissionNumber || '—',
    }
}

export const setParentsMemory = (rows) => {
    _parentsMemory = Array.isArray(rows) ? rows.map(mapStaffParentApiRowToListRow) : []
    return _parentsMemory
}

export const getParentsList = () => (_parentsMemory.length ? _parentsMemory : [])

export const getParentById = (id) => {
    const key = String(id || '')
    return getParentsList().find((parent) => parent.id === key || parent.parentId === key || parent.studentId === key) ?? null
}
