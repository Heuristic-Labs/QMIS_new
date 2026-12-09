import noProfile from '../../../assets/images/no-profile.png'
import { getStudentById } from './studentsListData'

const splitName = (fullName) => {
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return { firstName: '', middleName: '', lastName: '' }
    if (parts.length === 1) return { firstName: parts[0], middleName: '', lastName: '' }
    if (parts.length === 2) return { firstName: parts[0], middleName: '', lastName: parts[1] }
    return {
        firstName: parts[0],
        middleName: parts.slice(1, -1).join(' '),
        lastName: parts[parts.length - 1],
    }
}

/** Attendance rows come from `/attendance` calendar API on the view page — never invent punches here. */
export const ATTENDANCE_RECORDS = []

export const attendanceBadgeColor = {
    Present: 'bg-[#4CAF5033] text-[#4CAF50]',
    Absent: 'bg-[#FF000033] text-[#FF0000]',
    Leave: 'bg-[#FF980033] text-[#FF9800]',
    'Half Day': 'bg-[#2196F333] text-[#2196F3]',
}

/** Map enrolled student + admission snapshot only — no demo parent/medical overlays. */
export const getStudentFullProfileById = (id) => {
    const student = getStudentById(id)
    if (!student) return null

    const snap = student.admissionSnapshot || {}
    const nameParts = splitName(student.name)
    const streetAddress =
        snap.address ||
        [student.city, student.state, student.country].filter((part) => part && part !== '—').join(', ') ||
        '—'

    return {
        profileImage: student.profile || noProfile,
        admissionNumber: student.admissionNumber,
        firstName: snap.firstName || nameParts.firstName,
        middleName: snap.middleName || nameParts.middleName,
        lastName: snap.lastName || nameParts.lastName,
        admissionDate: snap.admissionDate || '—',
        class: student.className || snap.className || '—',
        classSection: student.section
            ? `Section ${student.section}`
            : student.classSection || '—',
        registrationFees: snap.registrationFees || '—',
        batchYear: snap.batchStartYear || '—',
        batchEndYear: snap.batchEndYear || '—',
        feesTimeline: snap.feesGroup || '—',
        status: student.status || snap.status || 'Active',
        studentId: student.id,
        rollNumber: student.rollNumber && student.rollNumber !== '—' ? student.rollNumber : '—',
        gender: student.gender || snap.gender || '—',
        religion: snap.religion || '—',
        caste: snap.caste || '—',
        dateOfBirth: student.dateOfBirth || snap.dateOfBirth || '—',
        bloodGroup: snap.bloodGroup || '—',
        height: snap.height || '—',
        weight: snap.weight || '—',
        medicalHistory: snap.medicalHistory || '—',
        previousSchool: snap.previousSchool || '—',
        address: {
            address: streetAddress,
            country: student.country || snap.country || '—',
            state: student.state || snap.state || '—',
            city: student.city || snap.city || '—',
            zipCode: snap.zipCode || '—',
        },
        contact: {
            mobileNumber: student.mobileNumber || snap.mobileNumber || '—',
            alternativeNumber: snap.altMobileNumber || '—',
            email: student.email || snap.email || '—',
        },
        transport: {
            routeList: snap.route || '—',
            busStop: snap.busStop || '—',
        },
        parent: {
            fatherName: snap.fatherName || student.parentName || '—',
            motherName: snap.motherName || student.motherName || '—',
            fatherOccupation: snap.fatherOccupation || student.parentOccupation || '—',
            motherOccupation: snap.motherOccupation || '—',
            fatherYearlyIncome: snap.fatherIncome || '—',
            motherYearlyIncome: snap.motherIncome || '—',
            siblings: snap.siblings || '—',
            address: {
                address: snap.parentAddress || streetAddress,
                country: snap.parentCountry || student.country || '—',
                state: snap.parentState || student.state || '—',
                city: snap.parentCity || student.city || '—',
                zipCode: snap.parentZipCode || '—',
            },
            contact: {
                mobileNumber: snap.parentMobileNumber || student.parentContact || '—',
                alternativeNumber: snap.parentAltMobileNumber || '—',
                email: snap.parentEmail || student.parentEmail || '—',
            },
        },
    }
}
