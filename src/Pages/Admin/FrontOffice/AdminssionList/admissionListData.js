import noProfile from '../../../../assets/images/no-profile.png'
import { hydrateEnrolledStudentsFromApi } from '../../../../Common/StudentDatabase/enrolledStudentsData.js'
import { isApiAdmissionsEnabled } from '../../../../services/apiClient.js'
import { feesGroupError, registrationFeeError } from '../../../../Common/ui/governance.js'
import {
    createAdmissionApi,
    enrollAdmissionApi,
    getAdmissionApi,
    listAdmissionsApi,
    mapAdmissionFromApi,
    studentLoginAllowedForClass,
    updateAdmissionApi,
} from '../../../../services/admissionsApi.js'

const STORAGE_KEY = 'schoolerp-admin-admissions'

/**
 * When the admissions API is on, the server owns admission records. `apiCache` only mirrors the last server
 * response so synchronous readers (Student Database, documents, allocation) keep working.
 * Offline / API-off: fail-closed empty list — localStorage is never the system of record.
 */
const apiAdmissionsOn = () => isApiAdmissionsEnabled()
let apiCache = null

const clearStaleAdmissionStorage = () => {
    try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

const isoToDisplayDate = (value) => {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/)
    return match ? `${match[3]}-${match[2]}-${match[1]}` : String(value || '')
}

/** Server dates are ISO (YYYY-MM-DD); every admission screen uses the DD-MM-YYYY display format. */
const normalizeApiAdmission = (record) => {
    const created = record.createdAt ? new Date(record.createdAt) : null
    return {
        ...record,
        admissionDate: isoToDisplayDate(record.admissionDate),
        dateOfBirth: isoToDisplayDate(record.dateOfBirth),
        createdDate: created && !Number.isNaN(created.getTime()) ? formatDate(created) : '',
    }
}

const upsertApiCache = (record) => {
    const rows = apiCache || []
    const index = rows.findIndex((item) => item.id === record.id)
    apiCache = index >= 0
        ? rows.map((item) => (item.id === record.id ? record : item))
        : [record, ...rows]
}

const apiFailure = (error, fallback) => ({
    success: false,
    message: error?.message || fallback,
    status: error?.status,
})

export const isAdmissionServerBacked = () => apiAdmissionsOn()

export const FEES_GROUP_OPTIONS = [
    'Annual Fees',
    'Tuition Fees',
    'Transport Fees',
    'Activity Fees',
]

export const ADMISSION_STATUS_OPTIONS = [
    'Pending Finance Approval',
    'Enrolled',
    'Active',
    'Rejected',
]

export const DEFAULT_ADMISSION_FORM = {
    fromEnquiryId: '',
    admissionDate: null,
    className: '',
    registrationFees: '',
    batchStartYear: null,
    batchEndYear: null,
    firstName: '',
    middleName: '',
    lastName: '',
    gender: '',
    religion: '',
    caste: '',
    address: '',
    dateOfBirth: null,
    country: '',
    state: '',
    city: '',
    zipCode: '',
    mobileNumber: '',
    altMobileNumber: '',
    email: '',
    previousSchool: '',
    bloodGroup: '',
    height: '',
    weight: '',
    medicalHistory: '',
    profileImage: '',
    modeOfTransport: '',
    route: '',
    busStop: '',
    fatherName: '',
    motherName: '',
    fatherOccupation: '',
    motherOccupation: '',
    fatherIncome: '',
    motherIncome: '',
    siblings: '',
    parentAddress: '',
    parentCountry: '',
    parentState: '',
    parentCity: '',
    parentZipCode: '',
    parentMobileNumber: '',
    parentAltMobileNumber: '',
    parentEmail: '',
    parentAccountEmail: '',
    parentAccountPassword: '',
    feesGroup: '',
    status: 'Pending Finance Approval',
    enrolledStudentId: '',
}

const formatDate = (date) => {
    if (!date) return ''
    const value = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(value.getTime())) return ''
    const day = String(value.getDate()).padStart(2, '0')
    const month = String(value.getMonth() + 1).padStart(2, '0')
    const year = value.getFullYear()
    return `${day}-${month}-${year}`
}

const parseStoredDate = (value) => {
    if (!value) return null
    if (value instanceof Date) return value
    const [day, month, year] = String(value).split('-').map(Number)
    if (!day || !month || !year) return null
    return new Date(year, month - 1, day)
}

const parseStoredYear = (value) => {
    if (!value) return null
    const year = Number(value)
    if (Number.isNaN(year)) return null
    return new Date(year, 0, 1)
}

const loadAdmissions = () => {
    if (apiAdmissionsOn()) return apiCache || []
    return []
}

export const getAllAdmissions = () => loadAdmissions()

export const getAdmissionById = (id) =>
    loadAdmissions().find((item) => String(item.id) === String(id)) ?? null

/** Load every admission from the server (API mode) or empty offline. */
export const hydrateAdmissionsFromApi = async () => {
    if (!apiAdmissionsOn()) return []
    clearStaleAdmissionStorage()
    apiCache = (await listAdmissionsApi()).map(normalizeApiAdmission)
    return apiCache
}

/** Load one admission by id from the server (API mode) or empty offline. */
export const fetchAdmissionById = async (id) => {
    if (!apiAdmissionsOn()) return null
    const record = normalizeApiAdmission(await getAdmissionApi(id))
    upsertApiCache(record)
    return record
}

export const generateAdmissionId = () => {
    const records = loadAdmissions()
    const max = records.reduce((acc, item) => {
        const numeric = Number(String(item.id).replace(/\D/g, ''))
        return Number.isNaN(numeric) ? acc : Math.max(acc, numeric)
    }, 0)
    const next = max + 1
    return {
        id: `ADM-${String(next).padStart(4, '0')}`,
        admissionNumber: `ADM-${String(next).padStart(4, '0')}`,
        rollNumber: `R-${String(next).padStart(4, '0')}`,
    }
}

export const getStudentDisplayName = (record) =>
    [record?.firstName, record?.middleName, record?.lastName]
        .map((part) => String(part || '').trim())
        .filter(Boolean)
        .join(' ') || '—'

export const getAdmissionProfileImage = (record) => record?.profileImage || noProfile

export const getAdmissionListBase = (pathname = '') =>
    pathname.startsWith('/front-office')
        ? '/front-office/admission-list'
        : '/admin/front-office/admission-list'

export const getAdmissionViewPath = (pathname, id) =>
    `${getAdmissionListBase(pathname)}/view/${id}`

export const getAdmissionEditPath = (pathname, id) =>
    `${getAdmissionListBase(pathname)}/edit/${id}`

const validateRequiredAdmissionFields = (payload) => {
    if (!String(payload.firstName || '').trim()) return { success: false, message: 'First name is required.' }
    if (!String(payload.mobileNumber || '').trim()) return { success: false, message: 'Mobile number is required.' }
    if (!payload.className) return { success: false, message: 'Class is required.' }
    const feeError = registrationFeeError(payload.registrationFees) || feesGroupError(payload.feesGroup)
    if (feeError) return { success: false, message: feeError }
    return null
}

export const createAdmission = async (payload) => {
    if (!apiAdmissionsOn()) {
        return { success: false, message: 'Admissions require a live API session.' }
    }
    const missing = validateRequiredAdmissionFields(payload)
    if (missing) return missing
    try {
        const record = normalizeApiAdmission(await createAdmissionApi(payload))
        upsertApiCache(record)
        return { success: true, record }
    } catch (error) {
        return apiFailure(error, 'Could not save the admission.')
    }
}

export const updateAdmission = async (id, payload) => {
    if (!apiAdmissionsOn()) {
        return { success: false, message: 'Admissions require a live API session.' }
    }
    const missing = validateRequiredAdmissionFields(payload)
    if (missing) return missing
    try {
        const record = normalizeApiAdmission(await updateAdmissionApi(id, payload))
        upsertApiCache(record)
        return { success: true, record }
    } catch (error) {
        return apiFailure(error, 'Could not update the admission.')
    }
}

export const deleteAdmission = () => ({
    success: false,
    message: apiAdmissionsOn()
        ? 'Admissions cannot be deleted once saved on the server.'
        : 'Admissions require a live API session.',
})
export const enrollAdmissionAsStudent = async (id) => {
    if (!apiAdmissionsOn()) {
        return { success: false, message: 'Enrolment requires a live API session.' }
    }
    const existing = getAdmissionById(id)
    try {
        const result = await enrollAdmissionApi(id, {
            // Student portal login is created only from Grade 6; the server also skips it without credentials.
            skipStudentAccount: existing ? !studentLoginAllowedForClass(existing.className) : false,
        })
        const record = normalizeApiAdmission(mapAdmissionFromApi(result.admission))
        upsertApiCache(record)
        // Pull the new student into the Student Database cache so it shows up without a reload.
        await hydrateEnrolledStudentsFromApi()
        return {
            success: true,
            record,
            studentId: String(result.student_id || ''),
            studentCode: result.student_code || '',
            parentCreated: Boolean(result.parent_created),
            parentMapped: Boolean(result.parent_user_id) && !result.parent_created,
            parentSkipped: !result.parent_user_id,
            studentLoginCreated: Boolean(result.student_created),
        }
    } catch (error) {
        return apiFailure(error, 'Could not enrol the student.')
    }
}

export const getPendingFinanceAdmissions = () => {
    return loadAdmissions().filter(
        (a) => a.status === 'Pending Finance Approval' || a.status === 'Pending Fee Payment' || (!a.enrolledStudentId && a.status !== 'Enrolled')
    )
}

export const approveAdmissionAndCollectFee = () => ({
    success: false,
    message: apiAdmissionsOn()
        ? 'With the server connected, the registration fee is cleared by Finance (receipt or waiver) and the student is enrolled from the Admission List.'
        : 'Admissions require a live API session.',
})

export const toAdmissionFormState = (record) => ({
    ...DEFAULT_ADMISSION_FORM,
    ...record,
    admissionDate: parseStoredDate(record?.admissionDate) || new Date(),
    dateOfBirth: parseStoredDate(record?.dateOfBirth),
    batchStartYear: parseStoredYear(record?.batchStartYear) || new Date(),
    batchEndYear: parseStoredYear(record?.batchEndYear) || new Date(),
})

export const filterAdmissions = (records, { search = '' } = {}) => {
    const query = search.trim().toLowerCase()
    if (!query) return records

    return records.filter((item) =>
        [
            getStudentDisplayName(item),
            item.rollNumber,
            item.admissionNumber,
            item.className,
            item.gender,
            item.mobileNumber,
            item.country,
            item.city,
            item.id,
        ].some((value) => String(value || '').toLowerCase().includes(query)),
    )
}

export const buildInitialAdmissionForm = (enquiryPrefill = null, fromEnquiryId = '') => {
    const base = {
        ...DEFAULT_ADMISSION_FORM,
        admissionDate: new Date(),
        batchStartYear: new Date(),
        batchEndYear: new Date(),
        fromEnquiryId,
    }

    if (!enquiryPrefill) return base

    return {
        ...base,
        firstName: enquiryPrefill.firstName || '',
        mobileNumber: enquiryPrefill.mobileNumber || '',
        email: enquiryPrefill.email || '',
        address: enquiryPrefill.address || '',
        className: enquiryPrefill.className || '',
        gender: enquiryPrefill.gender || '',
        city: enquiryPrefill.city || '',
        state: enquiryPrefill.state || '',
    }
}
