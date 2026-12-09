import noProfile from '../../../assets/images/no-profile.png'
import { isApiStudentsEnabled } from '../../../services/apiClient.js'
import {
    ensureEnrolledStudentDetailFromApi,
    getAllEnrolledStudents,
    getEnrolledStudentById,
    hydrateEnrolledStudentsFromApi,
} from '../../../Common/StudentDatabase/enrolledStudentsData.js'

export const GENDERS = ['Male', 'Female']

/** Retired — always empty. Use getStudentsList() after hydrateTeacherStudentsList(). */
export const DEFAULT_CLASS_10A_STUDENTS = []

const formatInr = (value) => {
    if (value == null || value === '' || Number.isNaN(Number(value))) return ''
    return `₹${Number(value).toLocaleString('en-IN')}`
}

/** Academic-year ledger status only — never admission/registration fee. */
const deriveFeeStatus = (row) => {
    if (row.feeStatus && row.feeStatus !== '—') return row.feeStatus
    const outstanding = Number(row.feeOutstanding ?? row.pendingFeeAmount)
    const paid = Number(row.feePaid)
    const total = Number(row.feeTotal ?? row.totalFees)
    if (Number.isFinite(outstanding)) {
        if (outstanding <= 0 && (paid > 0 || total > 0)) return 'Paid'
        if (outstanding > 0 && paid > 0) return 'Partial'
        if (outstanding > 0) return 'Pending'
    }
    return '—'
}

const mapApiStudentToTeacherRow = (row) => {
    const snap = row.admissionSnapshot || {}
    const parentName = snap.fatherName || row.fatherName || row.parentName || '—'
    const motherName = snap.motherName || row.motherName || ''
    const parentContact =
        snap.parentMobileNumber ||
        row.parentMobileNumber ||
        snap.mobileNumber ||
        row.mobileNumber ||
        '—'
    const parentEmail = snap.parentEmail || row.parentEmail || row.email || '—'
    const parentOccupation = snap.fatherOccupation || row.fatherOccupation || '—'
    const className = row.className || snap.className || ''
    const section = row.section || ''
    const rollRaw = row.rollNumber
    const rollNumber =
        rollRaw === 0 || rollRaw === '0' || (rollRaw != null && String(rollRaw).trim() !== '')
            ? String(rollRaw)
            : '—'
    const feeStatus = deriveFeeStatus(row)
    const outstanding = row.feeOutstanding ?? row.pendingFeeAmount
    const totalFees = row.feeTotal ?? row.totalFees

    return {
        id: String(row.id),
        admissionNumber: row.admissionNumber || snap.admissionNumber || '—',
        rollNumber,
        name: row.name || [row.firstName, row.lastName].filter(Boolean).join(' ') || '—',
        gender: row.gender || snap.gender || '—',
        email: row.email || snap.email || '—',
        mobileNumber: row.mobileNumber || snap.mobileNumber || '—',
        dateOfBirth: row.dateOfBirth || snap.dateOfBirth || '—',
        country: row.country || snap.country || '—',
        state: row.state || snap.state || '—',
        city: row.city || snap.city || '—',
        className,
        section,
        classSection: row.classSection || (section ? `${className}-${section}` : className || ''),
        placementStatus: row.placementStatus || '',
        status: row.status || 'Active',
        profile: row.profileImage || noProfile,
        feeStatus,
        feeOutstanding: outstanding,
        feePaid: row.feePaid,
        feeTotal: totalFees,
        pendingFeeAmount: formatInr(outstanding) || '—',
        totalFees: formatInr(totalFees) || '—',
        term1Status: row.term1Status || '—',
        term2Status: row.term2Status || '—',
        parentName,
        parentRelation: 'Father',
        motherName,
        parentContact,
        parentEmail,
        parentOccupation,
        studentHistory: {
            admissionDate: snap.admissionDate || '—',
            previousSchool: snap.previousSchool || '—',
            academicStanding: row.placementStatus || row.status || 'Active',
            attendanceRate: '—',
            conduct: '—',
            achievements: '—',
        },
        admissionSnapshot: snap,
        guardians: row.guardians || [],
    }
}

export const getStudentsList = () => {
    if (!isApiStudentsEnabled()) return []
    return getAllEnrolledStudents().map(mapApiStudentToTeacherRow)
}

/** @deprecated Always empty — use getStudentsList() after hydrate. */
export const STUDENTS_LIST = []

export const getStudentById = (id) => {
    if (!isApiStudentsEnabled()) return null
    const row = getEnrolledStudentById(id)
    return row ? mapApiStudentToTeacherRow(row) : null
}

/** Hydrate teacher roster from /students (already server-scoped for teachers). */
export async function hydrateTeacherStudentsList() {
    if (!isApiStudentsEnabled()) return getStudentsList()
    await hydrateEnrolledStudentsFromApi()
    return getStudentsList()
}

/** Ensure detail fields (parent names etc.) are loaded for a student view. */
export async function ensureTeacherStudentDetail(id) {
    if (!isApiStudentsEnabled()) return getStudentById(id)
    await ensureEnrolledStudentDetailFromApi(id)
    return getStudentById(id)
}
