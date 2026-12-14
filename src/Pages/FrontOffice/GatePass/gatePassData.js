/**
 * Front Office Student Gate Pass — campus SoT is /front-office/student-gate-passes.
 * Gatekeeper Security workspace keeps its own ops/campusJson path; FO pages do not write there.
 */

import {
    createFrontOfficeItem,
    decideFrontOfficeItem,
    deleteFrontOfficeItem,
    frontOfficeApiOn,
    hydrateFrontOfficeCollection,
    peekFrontOfficeCollection,
    updateFrontOfficeItem,
} from '../frontOfficeStore'
import {
    getAllEnrolledStudents,
    hydrateEnrolledStudentsFromApi,
} from '../../../Common/StudentDatabase/enrolledStudentsData'
import { isApiStudentsEnabled } from '../../../services/apiClient'
import { CAMPUS_NAME } from '../../../Common/GatePassSecurity/gatePassSecurityData'

export { CAMPUS_NAME }

const COLLECTION = 'student-gate-passes'
export const STUDENT_GATE_PASS_UPDATED_EVENT = 'schoolerp-fo-student-gate-passes-updated'

export const STATUS_OPTIONS = [
    'Pending Approval',
    'Pending',
    'Approved',
    'Ready for Exit',
    'Exit Recorded',
    'Returned',
    'Rejected',
    'Cancelled',
]

export const statusBadgeColor = {
    Pending: 'bg-amber-50 text-amber-700 border-amber-200',
    'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Ready for Exit': 'bg-blue-50 text-blue-700 border-blue-200',
    'Exit Recorded': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Returned: 'bg-slate-100 text-slate-700 border-slate-300',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
    Cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
    Overdue: 'bg-red-50 text-red-700 border-red-300',
    'Overdue Return': 'bg-red-50 text-red-700 border-red-300',
}

export const DEFAULT_GATE_PASS_FORM = {
    studentId: '',
    studentName: '',
    classSection: '',
    department: 'Academics - Secondary',
    gender: '',
    mobileNumber: '',
    city: '',
    reason: '',
    date: '',
    outTime: '11:00 AM',
    expectedDepartureTime: '11:00 AM',
    expectedReturnTime: '03:00 PM',
    accompanyingPerson: '',
    parentGuardianInfo: '',
    remarks: '',
    status: 'Pending Approval',
    profileImage: '',
}

export const formatGatePassDate = (date) => {
    if (!date) return ''
    const value = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(value.getTime())) return ''
    const day = String(value.getDate()).padStart(2, '0')
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const year = value.getFullYear()
    return `${day}-${month}-${year}`
}

export const parseGatePassDate = (value) => {
    if (!value) return new Date()
    if (value instanceof Date) return value
    const parts = String(value).split('-').map(Number)
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
        return new Date(parts[2], parts[1] - 1, parts[0])
    }
    return new Date()
}

export const formatOutTimeForDisplay = (value) => {
    if (!value) return '—'
    if (/^\d{2}:\d{2}$/.test(value)) {
        const [hours, minutes] = value.split(':').map(Number)
        const period = hours >= 12 ? 'PM' : 'AM'
        const hour12 = hours % 12 || 12
        return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`
    }
    return value
}

export const parseOutTimeForInput = (value) => {
    if (!value) return ''
    if (/^\d{2}:\d{2}$/.test(value)) return value

    const match = String(value).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
    if (!match) return ''

    let hours = Number(match[1])
    const minutes = match[2]
    const period = (match[3] || 'AM').toUpperCase()
    if (period === 'PM' && hours !== 12) hours += 12
    if (period === 'AM' && hours === 12) hours = 0
    return `${String(hours).padStart(2, '0')}:${minutes}`
}

const emitUpdated = () => {
    try {
        window.dispatchEvent(new CustomEvent(STUDENT_GATE_PASS_UPDATED_EVENT))
        window.dispatchEvent(new CustomEvent('schoolerp-gate-pass-updated'))
    } catch {
        /* ignore */
    }
}

const toUiStatus = (status) => {
    const raw = String(status || 'Pending').trim()
    if (raw === 'Pending') return 'Pending Approval'
    return raw || 'Pending Approval'
}

const toApiOutTime = (value) => {
    const display = String(value || '').trim()
    if (!display) return ''
    const asInput = parseOutTimeForInput(display)
    return asInput || display
}

export const hydrateRecord = (raw = {}) => {
    const id = String(raw.id || raw.gatePassId || '').trim()
    const status = toUiStatus(raw.status || raw.approvalStatus || raw.displayStatus)
    const departure = String(raw.expectedDepartureTime || raw.outTime || '').trim()
    return {
        ...raw,
        id,
        gatePassId: String(raw.gatePassId || id).trim() || id,
        studentId: String(raw.studentId || '').trim(),
        admissionNumber: String(raw.admissionNumber || '').trim(),
        studentName: String(raw.studentName || '').trim(),
        classSection: String(raw.classSection || '').trim(),
        department: String(raw.department || 'Academics - Secondary').trim(),
        gender: String(raw.gender || '').trim(),
        mobileNumber: String(raw.mobileNumber || '').trim(),
        city: String(raw.city || '').trim(),
        reason: String(raw.reason || '').trim(),
        date: String(raw.date || '').trim(),
        outTime: departure,
        expectedDepartureTime: departure,
        expectedReturnTime: String(raw.expectedReturnTime || '').trim(),
        accompanyingPerson: String(raw.accompanyingPerson || '').trim(),
        parentGuardianInfo: String(raw.parentGuardianInfo || '').trim(),
        remarks: String(raw.remarks || '').trim(),
        status,
        displayStatus: String(raw.displayStatus || status).trim() || status,
        requesterName: String(raw.requesterName || raw.createdBy || '').trim(),
        requesterRole: String(raw.requesterRole || '').trim(),
        createdBy: String(raw.createdBy || raw.requesterName || 'Front Office').trim(),
        createdAt: String(raw.createdAt || raw._createdAt || '').trim(),
        profileImage: String(raw.profileImage || '').trim(),
    }
}

/** Campus enrolled roster only — never invent gate-pass demo directory people. */
const enrolledRosterForGatePass = () => {
    const enrolled = getAllEnrolledStudents()
    if (enrolled.length > 0 || isApiStudentsEnabled()) {
        return enrolled.map((student) => {
            const admissionNumber = String(student.admissionNumber || '').trim()
            const id = String(student.id || '').trim()
            const displayId = admissionNumber || id
            return {
                studentId: id || displayId,
                admissionNumber,
                studentName: student.name || [student.firstName, student.lastName].filter(Boolean).join(' ') || 'Student',
                classSection: student.classSection || [student.className, student.section].filter(Boolean).join('-'),
                gender: student.gender || '',
                mobileNumber: student.mobileNumber || '',
                city: student.city || '',
                parentName: '',
                parentPhone: '',
            }
        })
    }
    return []
}

export const hydrateGatePassStudentsFromApi = () => hydrateEnrolledStudentsFromApi()

export const getEnrolledStudentSelectOptions = () => {
    const list = enrolledRosterForGatePass()
    return list.map((s) => {
        const labelId = s.admissionNumber || s.studentId
        return {
            value: s.studentId,
            label: `${labelId} — ${s.studentName} (${s.classSection || '—'})`,
        }
    })
}

export const mapStudentForGatePass = (studentId) => {
    const list = enrolledRosterForGatePass()
    const key = String(studentId || '').trim()
    const student = list.find((s) =>
        String(s.studentId || '') === key
        || String(s.admissionNumber || '') === key,
    )
    if (!student) return null

    return {
        studentId: student.studentId,
        admissionNumber: student.admissionNumber || '',
        studentName: student.studentName,
        classSection: student.classSection,
        department: student.department || 'Academics - Secondary',
        gender: student.gender,
        mobileNumber: student.mobileNumber,
        city: student.city,
        parentGuardianInfo: `${student.parentName || 'Parent'} (${student.parentPhone || student.mobileNumber})`,
        accompanyingPerson: student.parentName || 'Parent / Guardian',
        profileImage: '',
    }
}

export const hydrateStudentGatePassesFromApi = async () => {
    if (!frontOfficeApiOn()) return getStudentGatePasses()
    const rows = await hydrateFrontOfficeCollection(COLLECTION)
    emitUpdated()
    return (Array.isArray(rows) ? rows : []).map(hydrateRecord)
}

export const getStudentGatePasses = () => {
    if (!frontOfficeApiOn()) return []
    return peekFrontOfficeCollection(COLLECTION).map(hydrateRecord)
}

export const getStudentGatePassById = (id) => {
    const key = String(id || '').trim()
    if (!key) return null
    return getStudentGatePasses().find((row) => row.id === key || row.gatePassId === key) ?? null
}

const buildPayload = (payload, existing = null, meta = {}) => {
    const departure = String(
        payload.expectedDepartureTime || payload.outTime || existing?.expectedDepartureTime || '',
    ).trim()
    const requesterName = String(
        meta.requesterName || payload.requesterName || existing?.requesterName || 'Front Office',
    ).trim()
    return {
        studentId: String(payload.studentId || existing?.studentId || '').trim(),
        admissionNumber: String(payload.admissionNumber || existing?.admissionNumber || '').trim(),
        studentName: String(payload.studentName || existing?.studentName || '').trim(),
        classSection: String(payload.classSection || existing?.classSection || '').trim(),
        department: String(payload.department || existing?.department || 'Academics - Secondary').trim(),
        gender: String(payload.gender || existing?.gender || '').trim(),
        mobileNumber: String(payload.mobileNumber || existing?.mobileNumber || '').trim(),
        city: String(payload.city || existing?.city || '').trim(),
        reason: String(payload.reason || existing?.reason || '').trim(),
        date: String(payload.date || existing?.date || '').trim(),
        outTime: toApiOutTime(departure),
        expectedDepartureTime: departure,
        expectedReturnTime: String(
            payload.expectedReturnTime || existing?.expectedReturnTime || '',
        ).trim(),
        accompanyingPerson: String(
            payload.accompanyingPerson || existing?.accompanyingPerson || '',
        ).trim(),
        parentGuardianInfo: String(
            payload.parentGuardianInfo || existing?.parentGuardianInfo || '',
        ).trim(),
        remarks: String(payload.remarks || existing?.remarks || '').trim(),
        requesterName,
        requesterRole: String(meta.requesterRole || payload.requesterRole || existing?.requesterRole || 'prm').trim(),
        createdBy: requesterName,
        profileImage: String(payload.profileImage || existing?.profileImage || '').trim(),
    }
}

export const addStudentGatePass = async (payload, meta = {}) => {
    if (!frontOfficeApiOn()) {
        return { success: false, message: 'Front Office API is off. Sign in to create student gate passes.' }
    }
    const body = buildPayload(payload, null, meta)
    if (!body.studentId) return { success: false, message: 'Select a student.' }
    if (!body.reason) return { success: false, message: 'Reason is required.' }
    if (!body.date) return { success: false, message: 'Date is required.' }
    if (!body.expectedDepartureTime) return { success: false, message: 'Departure time is required.' }
    if (!body.expectedReturnTime) return { success: false, message: 'Expected return time is required.' }

    try {
        const row = await createFrontOfficeItem(COLLECTION, body)
        emitUpdated()
        return { success: true, record: hydrateRecord(row) }
    } catch (err) {
        return { success: false, message: err?.message || 'Could not save student gate pass.' }
    }
}

export const updateStudentGatePass = async (id, payload, meta = {}) => {
    if (!frontOfficeApiOn()) {
        return { success: false, message: 'Front Office API is off. Sign in to update student gate passes.' }
    }
    const existing = getStudentGatePassById(id)
    if (!existing) return { success: false, message: 'Gate pass not found.' }

    const body = buildPayload(payload, existing, meta)
    try {
        const row = await updateFrontOfficeItem(COLLECTION, existing.id, {
            ...body,
            id: existing.id,
            gatePassId: existing.id,
        })
        emitUpdated()
        return { success: true, record: hydrateRecord(row) }
    } catch (err) {
        return { success: false, message: err?.message || 'Could not update student gate pass.' }
    }
}

/** Principal approval: records Approved / Rejected through the server decision endpoint. */
export const decideStudentGatePassStatus = async (id, status, { remark = '' } = {}) => {
    if (!STATUS_OPTIONS.includes(status) || status === 'Pending') {
        return { success: false, message: 'Choose Approved or Rejected.' }
    }
    if (!frontOfficeApiOn()) {
        return { success: false, message: 'Front Office API is off. Sign in to decide student gate passes.' }
    }
    const existing = getStudentGatePassById(id)
    if (!existing) return { success: false, message: 'Gate pass not found.' }
    if (existing.status && existing.status !== 'Pending') {
        return { success: false, message: `Gate pass is already ${existing.status}.` }
    }
    try {
        const row = await decideFrontOfficeItem(COLLECTION, existing.id, { decision: status, remark })
        emitUpdated()
        return { success: true, record: hydrateRecord(row) }
    } catch (err) {
        return { success: false, message: err?.message || 'Could not record the decision.' }
    }
}

export const deleteStudentGatePass = async (id) => {
    if (!frontOfficeApiOn()) {
        return { success: false, message: 'Front Office API is off. Sign in to cancel student gate passes.' }
    }
    const existing = getStudentGatePassById(id)
    if (!existing) return { success: false, message: 'Gate pass not found.' }
    try {
        await deleteFrontOfficeItem(COLLECTION, existing.id)
        emitUpdated()
        return { success: true }
    } catch (err) {
        return { success: false, message: err?.message || 'Could not cancel gate pass.' }
    }
}

export const filterStudentGatePasses = (records, filters = {}) => {
    const search = String(filters.search || '').trim().toLowerCase()
    const status = String(filters.status || '').trim()
    return (Array.isArray(records) ? records : []).filter((record) => {
        if (status) {
            const ui = toUiStatus(record.status)
            if (ui !== status && record.status !== status && record.displayStatus !== status) {
                return false
            }
        }
        if (!search) return true
        return [
            record.gatePassId,
            record.id,
            record.studentId,
            record.studentName,
            record.classSection,
            record.reason,
            record.requesterName,
            record.createdBy,
        ]
            .join(' ')
            .toLowerCase()
            .includes(search)
    })
}

export const toGatePassFormState = (record) => ({
    ...DEFAULT_GATE_PASS_FORM,
    studentId: record?.studentId || '',
    studentName: record?.studentName || '',
    classSection: record?.classSection || '',
    department: record?.department || 'Academics - Secondary',
    gender: record?.gender || '',
    mobileNumber: record?.mobileNumber || '',
    city: record?.city || '',
    reason: record?.reason || '',
    date: record?.date || '',
    outTime: record?.expectedDepartureTime || record?.outTime || '11:00 AM',
    expectedDepartureTime: record?.expectedDepartureTime || record?.outTime || '11:00 AM',
    expectedReturnTime: record?.expectedReturnTime || '03:00 PM',
    accompanyingPerson: record?.accompanyingPerson || '',
    parentGuardianInfo: record?.parentGuardianInfo || '',
    remarks: record?.remarks || '',
    status: toUiStatus(record?.status || 'Pending Approval'),
    profileImage: record?.profileImage || '',
})

export const validateStudentGatePassForm = (formData) => {
    const errors = {}
    if (!formData.studentId) errors.studentId = 'Select a student.'
    if (!String(formData.reason || '').trim()) errors.reason = 'Reason is required.'
    if (!formData.date) errors.date = 'Date is required.'
    if (!String(formData.expectedDepartureTime || formData.outTime || '').trim()) {
        errors.expectedDepartureTime = 'Departure time is required.'
    }
    if (!String(formData.expectedReturnTime || '').trim()) {
        errors.expectedReturnTime = 'Expected return time is required.'
    }
    return errors
}
