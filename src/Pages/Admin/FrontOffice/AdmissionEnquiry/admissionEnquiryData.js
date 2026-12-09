import noProfile from '../../../../assets/images/no-profile.png'
import { isApiAdmissionsEnabled } from '../../../../services/apiClient'
import {
    convertEnquiryApi,
    createEnquiryApi,
    getEnquiryApi,
    listEnquiriesApi,
    updateEnquiryApi,
} from '../../../../services/admissionsApi'
import { isPathUnder } from '../../../../utils/pathPrefix'

const STORAGE_KEY = 'schoolerp-admin-admission-enquiries'
const apiAdmissionsEnabled = () => isApiAdmissionsEnabled()
export const ROUTE_BASE = '/admin/front-office/admission-enquiry'
export const FRONT_OFFICE_ROUTE_BASE = '/front-office/admission-enquiry'
export const PRO_ENQUIRY_ROUTE_BASE = '/pro/enquiries'

export const getEnquiryRouteBase = (pathname = '') => {
    if (isPathUnder(pathname, '/pro')) return PRO_ENQUIRY_ROUTE_BASE
    if (pathname.startsWith('/front-office')) return FRONT_OFFICE_ROUTE_BASE
    return ROUTE_BASE
}

export const getAddAdmissionPath = (pathname = '') => {
    // PRO portal is enquiry-focused; conversion still uses Front Office / Admin admission screens when opened from those portals.
    if (pathname.startsWith('/front-office')) return '/front-office/add-admission'
    if (isPathUnder(pathname, '/pro')) return '/pro/enquiries'
    return '/admin/front-office/add-admission'
}

export const getAdmissionListPath = (pathname = '') => {
    if (pathname.startsWith('/front-office')) return '/front-office/admission-list'
    if (isPathUnder(pathname, '/pro')) return '/pro/enquiries'
    return '/admin/front-office/admission-list'
}

export const isAdminFrontOfficePath = (pathname = '') =>
    pathname.startsWith('/admin/front-office')

export const GENDER_OPTIONS = ['Male', 'Female', 'Others']

export const SOURCE_OPTIONS = [
    'Advertisement',
    'Website',
    'Referral',
    'Walk-in',
    'Social Media',
    'School Event',
]

export const REFERENCE_OPTIONS = [
    'Parent',
    'Teacher',
    'Alumni',
    'Friend',
    'Agent',
    'Other',
]

export const STATUS_OPTIONS = ['Active', 'Success', 'In Active']

export const statusBadgeColor = {
    Success: 'bg-[#4CAF5033] text-[#4CAF50]',
    Active: 'bg-[#FF980033] text-[#FF9800]',
    'In Active': 'bg-[#FF000033] text-[#FF0000]',
}

export const DEFAULT_ENQUIRY_FORM = {
    name: '',
    mobileNumber: '',
    email: '',
    gender: '',
    address: '',
    description: '',
    note: '',
    enquiryDate: null,
    nextFollowUpDate: null,
    assignedTo: '',
    reference: '',
    source: '',
    className: '',
    numberOfChild: '',
    city: '',
    state: '',
    profileImage: '',
    profileImageFileId: null,
    status: 'Active',
}

const parseStoredDate = (value) => {
    if (!value) return null
    if (value instanceof Date) return value
    const raw = String(value)
    // ISO yyyy-mm-dd from API
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
        const date = new Date(raw)
        return Number.isNaN(date.getTime()) ? null : date
    }
    const [day, month, year] = raw.split('-').map(Number)
    if (!day || !month || !year) return null
    return new Date(year, month - 1, day)
}

const clearStaleEnquiryStorage = () => {
    try {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

export const getAllAdmissionEnquiries = async () => {
    if (apiAdmissionsEnabled()) {
        try {
            clearStaleEnquiryStorage()
            return await listEnquiriesApi()
        } catch (error) {
            console.error(error)
            return []
        }
    }
    return []
}

export const getAdmissionEnquiryById = async (id) => {
    if (apiAdmissionsEnabled()) {
        try {
            return await getEnquiryApi(id)
        } catch {
            return null
        }
    }
    return null
}

/** Required on every save (the backend enforces the same three). `id` is the form control to focus. */
export const ENQUIRY_REQUIRED_FIELDS = [
    { field: 'name', id: 'name', label: 'Name' },
    { field: 'mobileNumber', id: 'mobileNumber', label: 'Mobile Number' },
    { field: 'className', id: 'className', label: 'Class' },
]

export const getMissingEnquiryFields = (payload) =>
    ENQUIRY_REQUIRED_FIELDS.filter(({ field }) => !String(payload?.[field] ?? '').trim())

const missingEnquiryResult = (missing) => ({
    success: false,
    missing,
    message: `Please fill in the required field${missing.length > 1 ? 's' : ''}: ${missing.map((m) => m.label).join(', ')}.`,
})

export const createAdmissionEnquiry = async (payload) => {
    const missing = getMissingEnquiryFields(payload)
    if (missing.length) return missingEnquiryResult(missing)

    if (!apiAdmissionsEnabled()) {
        return { success: false, message: 'Admission enquiries require a live API session.' }
    }
    try {
        const record = await createEnquiryApi(payload)
        return { success: true, record }
    } catch (error) {
        return { success: false, message: error.message || 'Failed to save enquiry.' }
    }
}

export const updateAdmissionEnquiry = async (id, payload) => {
    const missing = getMissingEnquiryFields(payload)
    if (missing.length) return missingEnquiryResult(missing)

    if (!apiAdmissionsEnabled()) {
        return { success: false, message: 'Admission enquiries require a live API session.' }
    }
    try {
        const record = await updateEnquiryApi(id, payload)
        return { success: true, record }
    } catch (error) {
        return { success: false, message: error.message || 'Failed to update enquiry.' }
    }
}

export const updateAdmissionEnquiryStatus = async (id, status) => {
    if (!STATUS_OPTIONS.includes(status)) {
        return { success: false, message: 'Invalid status.' }
    }
    if (!apiAdmissionsEnabled()) {
        return { success: false, message: 'Admission enquiries require a live API session.' }
    }
    try {
        const current = await getEnquiryApi(id)
        const record = await updateEnquiryApi(id, { ...current, status })
        return { success: true, record }
    } catch (error) {
        return { success: false, message: error.message || 'Failed to update status.' }
    }
}

export const convertEnquiryToAdmission = async (id) => {
    if (!apiAdmissionsEnabled()) {
        return { success: false, message: 'Admission enquiries require a live API session.' }
    }
    try {
        const admission = await convertEnquiryApi(id)
        return { success: true, admission }
    } catch (error) {
        return { success: false, message: error.message || 'Convert failed.' }
    }
}

export const deleteAdmissionEnquiry = async (id) => {
    if (!apiAdmissionsEnabled()) {
        return { success: false, message: 'Admission enquiries require a live API session.' }
    }
    // Backend has no hard-delete yet — soft-close as In Active
    try {
        const current = await getEnquiryApi(id)
        await updateEnquiryApi(id, { ...current, status: 'In Active' })
        return { success: true }
    } catch (error) {
        return { success: false, message: error.message || 'Failed to delete enquiry.' }
    }
}

export const filterAdmissionEnquiries = (records, { search = '', status = '' } = {}) => {
    const query = search.trim().toLowerCase()
    return records.filter((item) => {
        const matchesStatus = !status || item.status === status
        if (!matchesStatus) return false
        if (!query) return true
        return [
            item.name,
            item.mobileNumber,
            item.email,
            item.className,
            item.source,
            item.city,
            item.state,
            item.id,
        ].some((value) => String(value || '').toLowerCase().includes(query))
    })
}

export const getEnquiryProfileImage = (record) => record?.profileImage || noProfile

export const toFormState = (record) => ({
    ...DEFAULT_ENQUIRY_FORM,
    ...record,
    enquiryDate: parseStoredDate(record?.enquiryDate) || new Date(),
    nextFollowUpDate: parseStoredDate(record?.nextFollowUpDate),
})

/** Map enquiry record fields into Add Admission form prefill */
export const mapEnquiryToAdmissionPrefill = (enquiry) => ({
    firstName: enquiry?.name || '',
    mobileNumber: enquiry?.mobileNumber || '',
    email: enquiry?.email || '',
    address: enquiry?.address || '',
    className: enquiry?.className || '',
    gender: enquiry?.gender || '',
    city: enquiry?.city || '',
    state: enquiry?.state || '',
})
