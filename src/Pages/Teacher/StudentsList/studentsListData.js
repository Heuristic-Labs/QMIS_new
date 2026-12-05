import noProfile from '../../../assets/images/no-profile.png'
import { isApiStudentsEnabled } from '../../../services/apiClient.js'
import {
    ensureEnrolledStudentDetailFromApi,
    getAllEnrolledStudents,
    getEnrolledStudentById,
    hydrateEnrolledStudentsFromApi,
} from '../../../Common/StudentDatabase/enrolledStudentsData.js'
import { getStudentsList as getCreatedStudentsList } from '../../../Common/RBAC/createdUsersData.js'

export const GENDERS = ['Male', 'Female']

/** Demo fallback only when the students API is disabled. */
export const DEFAULT_CLASS_10A_STUDENTS = [
    {
        id: 'STU-2024-1042',
        admissionNumber: 'ADM-2024-1042',
        rollNumber: '10A-01',
        name: 'Aarav Sharma',
        gender: 'Male',
        email: 'aarav.sharma@school.edu',
        mobileNumber: '+91 98765 43210',
        dateOfBirth: '14-08-2010',
        country: 'India',
        state: 'Kerala',
        city: 'Kochi',
        className: 'Class 10',
        section: 'A',
        classSection: '10-A',
        profile: noProfile,
        feeStatus: 'Paid',
        pendingFeeAmount: '₹0',
        totalFees: '₹65,000',
        term1Status: 'Paid',
        term2Status: 'Paid',
        parentName: 'Rajesh Sharma',
        parentRelation: 'Father',
        motherName: 'Meera Sharma',
        parentContact: '+91 98765 43210',
        parentEmail: 'rajesh.sharma@email.com',
        parentOccupation: 'Software Engineer',
        studentHistory: {
            admissionDate: '12-06-2023',
            previousSchool: 'Delhi Public School, Kochi',
            academicStanding: '—',
            attendanceRate: '—',
            conduct: '—',
            achievements: '—',
        },
    },
]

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

const mapDemoCreated = () => {
    const created = getCreatedStudentsList()
    if (!Array.isArray(created) || !created.length) return DEFAULT_CLASS_10A_STUDENTS
    const map = new Map()
    DEFAULT_CLASS_10A_STUDENTS.forEach((s) => map.set(s.id, s))
    created.forEach((c) => {
        map.set(c.id, {
            ...c,
            profile: c.profile || noProfile,
            feeStatus: c.feeStatus || 'Paid',
            pendingFeeAmount: c.pendingFeeAmount || '₹0',
            totalFees: c.totalFees || '₹65,000',
            term1Status: c.term1Status || 'Paid',
            term2Status: c.term2Status || 'Paid',
            parentName: c.fatherName || 'Parent',
            parentRelation: 'Father',
            motherName: c.motherName || '',
            parentContact: c.familyContactNumber || c.mobileNumber || '',
            parentEmail: c.email || '',
            parentOccupation: 'Employed',
            studentHistory: c.studentHistory || {
                admissionDate: '10-06-2024',
                previousSchool: c.previousSchool || 'Secondary School',
                academicStanding: 'Good',
                attendanceRate: '94.0%',
                conduct: 'Good',
                achievements: 'Active participant in school activities',
            },
        })
    })
    return Array.from(map.values())
}

export const getStudentsList = () => {
    if (isApiStudentsEnabled()) {
        return getAllEnrolledStudents().map(mapApiStudentToTeacherRow)
    }
    return mapDemoCreated()
}

export const STUDENTS_LIST = DEFAULT_CLASS_10A_STUDENTS

export const getStudentById = (id) => {
    if (isApiStudentsEnabled()) {
        const row = getEnrolledStudentById(id)
        return row ? mapApiStudentToTeacherRow(row) : null
    }
    return getStudentsList().find((student) => String(student.id) === String(id)) ?? null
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
