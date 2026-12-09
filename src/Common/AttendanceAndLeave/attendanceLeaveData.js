/**
 * Centralized Enterprise Attendance & Leave Management Data Engine
 * Single Source of Truth for:
 * - Attendance Records & Department Shift Timings
 * - Late Arrival & Early Departure Calculation
 * - Academic vs Non-Academic HR Leave Policies
 * - Dynamic Leave Allocation, Accrual & Carry-Forward Calculation
 * - Hierarchical Access Scoping & Leave Approvals
 * - Bi-directional Attendance & Leave Synchronization
 */

import { ROLES } from '../../constants/roles.js'
import { recordAuditLog, dispatchNotification } from '../AuditAndNotifications/centralAuditEngine.js'
import { apiRequest } from '../../services/apiClient.js'
import { canUseLeaveApi, createLeaveApi, decideLeaveApi, listLeaveApi } from '../../services/leaveApi.js'

export const ATTENDANCE_STORAGE_KEY = 'schoolerp-attendance-ledger-v1'
export const LEAVE_REQUESTS_STORAGE_KEY = 'schoolerp-leave-requests'
export const HR_POLICIES_STORAGE_KEY = 'schoolerp-hr-leave-policies-v1'
export const SHIFT_CONFIG_STORAGE_KEY = 'schoolerp-shift-timings-v1'
export const LEAVE_LEDGER_STORAGE_KEY = 'schoolerp-leave-ledger-v1'

export const CURRENT_ACADEMIC_YEAR = '2025-2026'
export const ACADEMIC_YEARS = ['2025-2026', '2026-2027']

// ==========================================
// 1. DEPARTMENT SHIFTS & WORKING TIMINGS
// ==========================================

export const DEFAULT_DEPARTMENT_SHIFTS = [
    {
        department: 'Academics & Teaching',
        category: 'Academic',
        shiftName: 'Academic Morning Shift',
        startTime: '08:30 AM',
        endTime: '03:45 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Fri',
        weeklyOff: 'Saturday, Sunday',
    },
    {
        department: 'Administration',
        category: 'Non-Academic',
        shiftName: 'General Admin Shift',
        startTime: '09:00 AM',
        endTime: '05:00 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat (2nd Sat Off)',
        weeklyOff: 'Sunday',
    },
    {
        department: 'Stores & Procurement',
        category: 'Non-Academic',
        shiftName: 'Warehouse Operations Shift',
        startTime: '09:00 AM',
        endTime: '05:30 PM',
        gracePeriodMinutes: 15,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat',
        weeklyOff: 'Sunday',
    },
    {
        department: 'Transport & Fleet Logistics',
        category: 'Non-Academic',
        shiftName: 'Fleet Dual-Route Split Shift',
        startTime: '06:30 AM',
        endTime: '05:00 PM',
        gracePeriodMinutes: 15,
        lateThresholdMinutes: 20,
        halfDayHours: 4.5,
        workingDays: 'Mon - Fri',
        weeklyOff: 'Saturday, Sunday',
    },
    {
        department: 'Human Resources (HR)',
        category: 'Non-Academic',
        shiftName: 'Corporate HR Shift',
        startTime: '09:00 AM',
        endTime: '05:30 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat (Alt Sat)',
        weeklyOff: 'Sunday',
    },
    {
        department: 'Finance & Accounts',
        category: 'Non-Academic',
        shiftName: 'Finance Operations Shift',
        startTime: '09:00 AM',
        endTime: '05:00 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat',
        weeklyOff: 'Sunday',
    },
    {
        department: 'IT Support & Systems',
        category: 'Non-Academic',
        shiftName: 'IT Systems Infrastructure Shift',
        startTime: '08:45 AM',
        endTime: '05:15 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat',
        weeklyOff: 'Sunday',
    },
    {
        department: 'Campus Security & Access Control',
        category: 'Non-Academic',
        shiftName: 'Security Gate Shift A',
        startTime: '07:00 AM',
        endTime: '03:30 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 15,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sun (Rotational)',
        weeklyOff: 'Rotational Day Off',
    },
    {
        department: 'Facilities & Campus Sanitation',
        category: 'Non-Academic',
        shiftName: 'Campus Maintenance Shift',
        startTime: '07:30 AM',
        endTime: '04:00 PM',
        gracePeriodMinutes: 15,
        lateThresholdMinutes: 30,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat',
        weeklyOff: 'Sunday',
    },
    {
        department: 'Dining & Nutrition (Café)',
        category: 'Non-Academic',
        shiftName: 'Kitchen & Dining Shift',
        startTime: '07:00 AM',
        endTime: '03:30 PM',
        gracePeriodMinutes: 10,
        lateThresholdMinutes: 20,
        halfDayHours: 4.0,
        workingDays: 'Mon - Sat',
        weeklyOff: 'Sunday',
    },
]

// ==========================================
// 2. HR LEAVE POLICIES (ACADEMIC vs NON-ACADEMIC)
// ==========================================

export const DEFAULT_HR_POLICIES = {
    academic: {
        categoryName: 'Academic HR Policy',
        applicableTo: 'Teaching Staff, Department Heads, Academic Coordinators, Class Teachers',
        effectiveDate: '01-06-2025',
        leaveYear: 'June 2025 - May 2026',
        categories: [
            {
                code: 'CL',
                name: 'Casual Leave',
                annualEntitlement: 12,
                monthlyAccrual: 1.0,
                maxConsecutiveDays: 3,
                minNoticeDays: 2,
                halfDayAllowed: true,
                docRequired: false,
                carryForwardAllowed: true,
                maxCarryForward: 5,
                encashable: false,
                description: 'For personal affairs, urgent domestic matters, and unforeseen casual obligations.',
            },
            {
                code: 'SL',
                name: 'Sick Leave',
                annualEntitlement: 10,
                monthlyAccrual: 0.83,
                maxConsecutiveDays: 7,
                minNoticeDays: 0,
                halfDayAllowed: false,
                docRequired: true,
                docRequirementThreshold: 2,
                carryForwardAllowed: true,
                maxCarryForward: 7,
                encashable: false,
                description: 'Medical indisposition requiring physician consultation. Medical certificate needed if > 2 days.',
            },
            {
                code: 'EL',
                name: 'Earned / Vacation Leave',
                annualEntitlement: 15,
                monthlyAccrual: 1.25,
                maxConsecutiveDays: 14,
                minNoticeDays: 14,
                halfDayAllowed: false,
                docRequired: false,
                carryForwardAllowed: true,
                maxCarryForward: 15,
                encashable: true,
                description: 'Planned term break or summer recess leave, approved by Principal/Director.',
            },
            {
                code: 'ML',
                name: 'Medical Leave',
                annualEntitlement: 12,
                monthlyAccrual: 1.0,
                maxConsecutiveDays: 15,
                minNoticeDays: 1,
                halfDayAllowed: false,
                docRequired: true,
                docRequirementThreshold: 1,
                carryForwardAllowed: true,
                maxCarryForward: 10,
                encashable: false,
                description: 'Extended medical conditions, hospital admission or post-operative recovery.',
            },
            {
                code: 'MatL',
                name: 'Maternity Leave',
                annualEntitlement: 180,
                monthlyAccrual: 0,
                maxConsecutiveDays: 180,
                minNoticeDays: 30,
                halfDayAllowed: false,
                docRequired: true,
                docRequirementThreshold: 1,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Statutory maternity leave for female academic employees with full pay.',
            },
            {
                code: 'LOP',
                name: 'Loss of Pay (Unpaid Leave)',
                annualEntitlement: 0,
                monthlyAccrual: 0,
                maxConsecutiveDays: 30,
                minNoticeDays: 3,
                halfDayAllowed: true,
                docRequired: false,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Unpaid leave granted on compassionate grounds when paid entitlements are exhausted.',
            },
            {
                code: 'PERM',
                name: 'Permission (Short Leave)',
                annualEntitlement: 24,
                monthlyAccrual: 2,
                maxConsecutiveDays: 0,
                maxHoursPerRequest: 2,
                minNoticeDays: 1,
                halfDayAllowed: false,
                docRequired: false,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Short absence permission up to 2 hours per session (max 2 permissions per calendar month). Does not deduct from leave days.',
            },
        ],
    },
    nonAcademic: {
        categoryName: 'Non-Academic HR Policy',
        applicableTo: 'Administration, Stores, Transport, Finance, IT, Facilities, Sanitation, Security, Dining',
        effectiveDate: '01-04-2025',
        leaveYear: 'April 2025 - March 2026',
        categories: [
            {
                code: 'CL',
                name: 'Casual Leave',
                annualEntitlement: 14,
                monthlyAccrual: 1.16,
                maxConsecutiveDays: 4,
                minNoticeDays: 2,
                halfDayAllowed: true,
                docRequired: false,
                carryForwardAllowed: true,
                maxCarryForward: 7,
                encashable: false,
                description: 'Non-academic staff casual leave for personal or domestic matters.',
            },
            {
                code: 'SL',
                name: 'Sick Leave',
                annualEntitlement: 12,
                monthlyAccrual: 1.0,
                maxConsecutiveDays: 10,
                minNoticeDays: 0,
                halfDayAllowed: false,
                docRequired: true,
                docRequirementThreshold: 2,
                carryForwardAllowed: true,
                maxCarryForward: 8,
                encashable: false,
                description: 'Medical leaves for staff. Doctor certificate mandatory for leaves exceeding 2 days.',
            },
            {
                code: 'EL',
                name: 'Privilege / Earned Leave',
                annualEntitlement: 18,
                monthlyAccrual: 1.5,
                maxConsecutiveDays: 15,
                minNoticeDays: 10,
                halfDayAllowed: false,
                docRequired: false,
                carryForwardAllowed: true,
                maxCarryForward: 20,
                encashable: true,
                description: 'Accumulated earned privilege leaves for annual vacation or planned leaves.',
            },
            {
                code: 'CompOff',
                name: 'Compensatory Off',
                annualEntitlement: 6,
                monthlyAccrual: 0.5,
                maxConsecutiveDays: 2,
                minNoticeDays: 1,
                halfDayAllowed: true,
                docRequired: false,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Earned by working on institution-mandated weekend shifts, sports meets, or audits.',
            },
            {
                code: 'ML',
                name: 'Medical Leave',
                annualEntitlement: 10,
                monthlyAccrual: 0.83,
                maxConsecutiveDays: 14,
                minNoticeDays: 1,
                halfDayAllowed: false,
                docRequired: true,
                docRequirementThreshold: 1,
                carryForwardAllowed: true,
                maxCarryForward: 6,
                encashable: false,
                description: 'Non-academic employee inpatient or outpatient medical treatments.',
            },
            {
                code: 'LOP',
                name: 'Loss of Pay (Unpaid Leave)',
                annualEntitlement: 0,
                monthlyAccrual: 0,
                maxConsecutiveDays: 30,
                minNoticeDays: 2,
                halfDayAllowed: true,
                docRequired: false,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Authorized unpaid absence once statutory leaves are exhausted.',
            },
            {
                code: 'PERM',
                name: 'Permission (Short Leave)',
                annualEntitlement: 24,
                monthlyAccrual: 2,
                maxConsecutiveDays: 0,
                maxHoursPerRequest: 2,
                minNoticeDays: 1,
                halfDayAllowed: false,
                docRequired: false,
                carryForwardAllowed: false,
                maxCarryForward: 0,
                encashable: false,
                description: 'Short absence permission up to 2 hours per session (max 2 permissions per calendar month). Does not deduct from leave days.',
            },
        ],
    },
}

// ==========================================
// 3. ENTERPRISE EMPLOYEE DIRECTORY
// ==========================================

/** Live staff come from HR API hydrate — never invent campus employees offline. */
export const ENTERPRISE_EMPLOYEES = []

// ==========================================
// 4. LATE ARRIVAL & ATTENDANCE TIME CALCULATOR
// ==========================================

export const parseTimeStringToMinutes = (timeStr) => {
    if (!timeStr || timeStr === '-') return null
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i)
    if (!match) return null
    let hours = parseInt(match[1], 10)
    const minutes = parseInt(match[2], 10)
    const meridian = match[3] ? match[3].toUpperCase() : null

    if (meridian === 'PM' && hours < 12) hours += 12
    if (meridian === 'AM' && hours === 12) hours = 0

    return hours * 60 + minutes
}

export const formatMinutesToDuration = (minutes) => {
    if (minutes <= 0) return '0m'
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h === 0) return `${m}m`
    return `${h}h ${m}m`
}

/**
 * Calculates late duration and early departure based on department shift.
 */
export const evaluateAttendanceTimings = (arg1, arg2, arg3) => {
    let checkInStr = ''
    let checkOutStr = ''
    let shift = null

    if (typeof arg1 === 'string' && (arg1.includes(':') || arg1 === '-')) {
        checkInStr = arg1
        checkOutStr = arg2
        shift = arg3 || DEFAULT_DEPARTMENT_SHIFTS[0]
    } else {
        const dept = (arg1 || '').toLowerCase()
        checkInStr = arg2
        checkOutStr = arg3
        const shifts = getDepartmentShifts()
        shift =
            shifts.find(
                (s) =>
                    s.department.toLowerCase().includes(dept) ||
                    dept.includes(s.department.toLowerCase())
            ) || DEFAULT_DEPARTMENT_SHIFTS[0]
    }

    if (!checkInStr || checkInStr === '-') {
        return {
            workingHours: '0h 0m',
            lateDurationMinutes: 0,
            lateMinutes: 0,
            lateFormatted: '0m',
            lateStatus: 'Absent',
            isLate: false,
            earlyDepartureMinutes: 0,
            earlyMinutes: 0,
            earlyFormatted: '0m',
            isEarlyDeparture: false,
            status: 'Absent',
        }
    }

    const checkInMins = parseTimeStringToMinutes(checkInStr)
    const shiftStartMins = parseTimeStringToMinutes(shift.startTime)
    const shiftEndMins = parseTimeStringToMinutes(shift.endTime)
    const graceMinutes = shift.gracePeriodMinutes || 10

    let lateDurationMinutes = 0
    let lateStatus = 'On Time'

    if (checkInMins !== null && shiftStartMins !== null) {
        const diff = checkInMins - shiftStartMins
        if (diff > graceMinutes) {
            lateDurationMinutes = diff
            lateStatus = 'Late Arrival'
        }
    }

    let earlyDepartureMinutes = 0
    if (checkOutStr && checkOutStr !== '-') {
        const checkOutMins = parseTimeStringToMinutes(checkOutStr)
        if (checkOutMins !== null && shiftEndMins !== null) {
            const earlyDiff = shiftEndMins - checkOutMins
            if (earlyDiff > 10) {
                earlyDepartureMinutes = earlyDiff
            }
        }
    }

    let workingHours = '8h 0m'
    if (checkInStr && checkOutStr && checkInStr !== '-' && checkOutStr !== '-') {
        const inM = parseTimeStringToMinutes(checkInStr)
        const outM = parseTimeStringToMinutes(checkOutStr)
        if (inM !== null && outM !== null && outM > inM) {
            const span = outM - inM
            workingHours = formatMinutesToDuration(span)
        }
    }

    const isLate = lateDurationMinutes > 0
    const isEarlyDeparture = earlyDepartureMinutes > 0
    const status = isLate ? 'Late Arrival' : isEarlyDeparture ? 'Early Departure' : 'Present'

    return {
        workingHours,
        lateDurationMinutes,
        lateMinutes: lateDurationMinutes,
        lateFormatted: formatMinutesToDuration(lateDurationMinutes),
        lateStatus,
        isLate,
        earlyDepartureMinutes,
        earlyMinutes: earlyDepartureMinutes,
        earlyFormatted: formatMinutesToDuration(earlyDepartureMinutes),
        isEarlyDeparture,
        status,
    }
}

// ==========================================
// 5. ATTENDANCE SEED LEDGER (REALISTIC RECORDS)
// ==========================================

export const generateInitialAttendanceRecords = () => []

// ==========================================
// 6. SEED LEAVE REQUESTS
// ==========================================

export const INITIAL_LEAVE_REQUESTS = []

// ==========================================
// 7. STORAGE ACCESSORS & SYNCHRONIZATION
// ==========================================

let _memoryAttendance = null
let _memoryLeaveRequests = null
let _memoryHrPolicies = null
let _memoryDepartmentShifts = null

// ==========================================
// 7a. SERVER SOURCE OF TRUTH (backend session)
// ==========================================
// With a real backend session, leave requests and staff attendance come from the API and are held
// in memory only, so a reload or another person signing in never sees stale browser copies.
// Policies, ledger, carry-forward, regularization and shift timings have no server endpoint yet and
// stay in the browser.

export const ATTENDANCE_LEAVE_UPDATED_EVENT = 'schoolerp-leave-requests-updated'

let _apiLeaveRequests = []
let _apiAttendance = []
let _apiSelf = { employeeId: '', name: '' }

export const isAttendanceLeaveApiMode = () => canUseLeaveApi()

/** Compare role codes from the server ('superadmin') and route-style keys ('super-admin') alike. */
export const roleKeyOf = (role) => String(role || '').trim().toLowerCase().replace(/[-_\s]/g, '')

const API_ROLE_LABELS = {
    superadmin: 'Super Admin',
    admin: 'Admin',
    director: 'Director',
    managing_director: 'Managing Director',
    principal: 'Principal',
    coordinator: 'Coordinator',
    teacher: 'Teacher',
    hr: 'HR',
    prm: 'Front Office',
    pro: 'PRO',
    gatekeeper: 'Gate Keeper',
    gatekeepermanager: 'Gate Keeper Manager',
    transportmanager: 'Transport Manager',
    driver: 'Driver',
    jointdirector: 'Joint Director',
}

export const apiRoleLabel = (role) => {
    const key = String(role || '').trim()
    if (!key) return ''
    return API_ROLE_LABELS[key] || key.replace(/^\w/, (c) => c.toUpperCase())
}

const isoToDmy = (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''))
    return match ? `${match[3]}-${match[2]}-${match[1]}` : String(value || '')
}

const nameFromEmail = (email) => {
    const text = String(email || '').trim()
    return text.includes('@') ? text.split('@')[0] : text || 'Staff'
}

const mapApiLeave = (item, isMine) => {
    const isPermission = item.leaveType === 'Permission'
    const name = isMine && _apiSelf.name ? _apiSelf.name : nameFromEmail(item.requestedBy)
    const roleLabel = apiRoleLabel(item.submitterRole) || 'Staff'
    const chain = Array.isArray(item.chain) ? item.chain : []
    const history = [{ action: 'Submitted', actor: name, timestamp: isoToDmy(item.appliedDate), remarks: '' }]
    if (item.status && item.status !== 'Pending') {
        history.push({
            action: item.status,
            actor: apiRoleLabel(chain[item.currentLevel ?? chain.length - 1]) || 'Approver',
            timestamp: '',
            remarks: item.approverRemarks || '',
        })
    }
    return {
        id: item.id,
        leaveRequestId: item.leaveRequestId,
        employeeId: isMine && _apiSelf.employeeId ? _apiSelf.employeeId : String(item.requestedBy || ''),
        employeeName: name,
        requestedBy: name,
        requestedByEmail: item.requestedBy || '',
        submitterRole: item.submitterRole,
        department: roleLabel,
        designation: roleLabel,
        leaveCategory: item.leaveType,
        leaveType: item.leaveType,
        leaveTypeCode: isPermission ? 'PERM' : '',
        fromDate: item.fromDate,
        toDate: item.toDate,
        totalDays: isPermission ? 0 : Number(item.totalDays || 0),
        permissionHours: isPermission ? item.hours : null,
        isHalfDay: false,
        reason: item.reason || '',
        appliedDate: isoToDmy(item.appliedDate),
        appliedOn: isoToDmy(item.appliedDate),
        requestedTo:
            (item.status === 'Pending' && item.approverRole
                ? apiRoleLabel(item.approverRole)
                : null)
            || apiRoleLabel(item.requestedTo)
            || item.requestedTo
            || '',
        approverRole:
            item.status === 'Pending'
                ? (item.approverRole || chain[0] || null)
                : (item.approverRole || null),
        chain,
        currentLevel: item.currentLevel ?? 0,
        status: item.status || 'Pending',
        approverRemarks: item.approverRemarks || '',
        approvalHistory: history,
        isMine,
        fromApi: true,
    }
}

const mapApiAttendance = (body, isMine) => ({
    ...body,
    id: String(body.id || ''),
    employeeId: isMine && _apiSelf.employeeId ? _apiSelf.employeeId : String(body.employeeId || ''),
    employeeName: body.employeeName || body.name || (isMine ? _apiSelf.name : '') || '',
    department: body.department || '',
    category: body.category || '',
    date: isoToDmy(body.date),
    checkInTime: body.checkInTime || body.punchIn || body.checkIn || '—',
    checkOutTime: body.checkOutTime || body.punchOut || body.checkOut || '—',
    lateDurationMinutes: Number(body.lateDurationMinutes || 0),
    earlyDepartureMinutes: Number(body.earlyDepartureMinutes || 0),
    status: body.status || 'Present',
    remarks: body.remarks || '',
    source: 'api',
    overrideHistory: Array.isArray(body.overrideHistory) ? body.overrideHistory : [],
    isMine,
})

const notifyAttendanceLeaveUpdated = () => {
    try {
        window.dispatchEvent(new CustomEvent(ATTENDANCE_LEAVE_UPDATED_EVENT))
    } catch {
        /* ignore */
    }
}

/**
 * Reload leave requests (mine, received, campus-wide where allowed) and attendance (own, campus-wide
 * where allowed) from the server. `self` maps the signed-in user's rows onto the workspace profile id.
 */
export const hydrateAttendanceLeaveFromApi = async (self) => {
    if (!isAttendanceLeaveApiMode()) return false
    if (self) _apiSelf = { employeeId: self.employeeId || '', name: self.name || '' }
    const [mine, received, all, myAttendance, campusAttendance] = await Promise.allSettled([
        listLeaveApi('mine'),
        listLeaveApi('received'),
        listLeaveApi('all'),
        apiRequest('/hr/attendance/mine'),
        apiRequest('/hr/attendance'),
    ])
    if (mine.status === 'rejected') throw mine.reason
    const rows = (result) => (result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : [])

    const leave = new Map()
    rows(mine).forEach((item) => leave.set(item.id, mapApiLeave(item, true)))
    ;[...rows(received), ...rows(all)].forEach((item) => {
        if (!leave.has(item.id)) leave.set(item.id, mapApiLeave(item, false))
    })
    _apiLeaveRequests = [...leave.values()]

    const attendance = new Map()
    rows(myAttendance).forEach((body) => attendance.set(String(body.id), mapApiAttendance(body, true)))
    rows(campusAttendance).forEach((body) => {
        if (!attendance.has(String(body.id))) attendance.set(String(body.id), mapApiAttendance(body, false))
    })
    _apiAttendance = [...attendance.values()]

    notifyAttendanceLeaveUpdated()
    return true
}

const API_LEAVE_TYPE_BY_CODE = {
    CL: 'Casual Leave',
    SL: 'Sick Leave',
    ML: 'Medical Leave',
    EM: 'Emergency Leave',
    PL: 'Personal Leave',
    WO: 'Week-Off',
    PERM: 'Permission',
}

const SERVER_LEAVE_TYPES = new Set([
    'Sick Leave',
    'Casual Leave',
    'Emergency Leave',
    'Personal Leave',
    'Medical Leave',
    'Week-Off',
    'Permission',
])

/** File the signed-in user's own leave or permission on the server. */
export const submitLeaveRequestViaApi = async (data) => {
    const isPermission =
        data.leaveTypeCode === 'PERM' || String(data.leaveCategory || '').toLowerCase().includes('permission')
    const fromName = [data.leaveType, data.leaveCategory].find((value) => SERVER_LEAVE_TYPES.has(String(value || '').trim()))
    const leaveType = isPermission
        ? 'Permission'
        : (API_LEAVE_TYPE_BY_CODE[data.leaveTypeCode] || fromName || null)
    if (!leaveType) {
        throw new Error(
            `${data.leaveType || 'This leave type'} cannot be filed on the server yet. Use Casual, Sick, Medical, Emergency, Personal, Week-Off, or Permission.`,
        )
    }
    if (data.isHalfDay) {
        throw new Error('Half-day leave cannot be filed on the server yet. Apply for a full day or use Permission (up to 2 hours).')
    }
    const fromDate = data.startDate || data.fromDate
    const toDate = isPermission ? fromDate : data.endDate || data.toDate
    const created = await createLeaveApi({
        leaveType,
        fromDate,
        toDate,
        hours: isPermission ? Number(data.permissionHours) : null,
        reason: String(data.reason || '').trim(),
    })
    await hydrateAttendanceLeaveFromApi()
    return _apiLeaveRequests.find((r) => r.id === created?.id) || mapApiLeave(created, true)
}

/** Approve or reject at the signed-in user's level; the server decides who may act. */
export const decideLeaveRequestViaApi = async (requestId, decision, remarks = '') => {
    if (decision === 'Rejected' && !String(remarks || '').trim()) {
        throw new Error('Rejection rationale is mandatory when rejecting a leave application.')
    }
    await decideLeaveApi(requestId, decision === 'Approved' ? 'approve' : 'deny', String(remarks || '').trim())
    await hydrateAttendanceLeaveFromApi()
    const request = _apiLeaveRequests.find((r) => r.id === requestId) || { id: requestId, status: decision }
    return { success: true, request }
}

export const getAttendanceRecords = () => {
    if (isAttendanceLeaveApiMode()) return _apiAttendance
    // Fail-closed offline: never generateInitialAttendanceRecords() demo punches.
    if (Array.isArray(_memoryAttendance)) return _memoryAttendance
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(ATTENDANCE_STORAGE_KEY)
        }
    } catch {
        /* ignore */
    }
    _memoryAttendance = []
    return []
}

export const saveAttendanceRecords = (records) => {
    _memoryAttendance = records
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(records))
        }
    } catch {
        /* ignore */
    }
}

export const getLeaveRequests = () => {
    if (isAttendanceLeaveApiMode()) return _apiLeaveRequests
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(LEAVE_REQUESTS_STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed) && parsed.length > 0) return parsed
            }
        }
    } catch {
        /* ignore */
    }
    if (_memoryLeaveRequests && Array.isArray(_memoryLeaveRequests) && _memoryLeaveRequests.length > 0) {
        return _memoryLeaveRequests
    }
    return []
}

export const saveLeaveRequests = (requests) => {
    _memoryLeaveRequests = requests
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(LEAVE_REQUESTS_STORAGE_KEY, JSON.stringify(requests))
        }
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem(LEAVE_REQUESTS_STORAGE_KEY, JSON.stringify(requests))
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('schoolerp-leave-requests-updated'))
        }
    } catch {
        /* ignore */
    }
}

export const getHrPolicies = () => {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(HR_POLICIES_STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (parsed && parsed.academic && parsed.nonAcademic) return parsed
            }
        }
    } catch {
        /* ignore */
    }
    if (_memoryHrPolicies && _memoryHrPolicies.academic && _memoryHrPolicies.nonAcademic) {
        return _memoryHrPolicies
    }
    saveHrPolicies(DEFAULT_HR_POLICIES)
    return DEFAULT_HR_POLICIES
}

export const saveHrPolicies = (policies) => {
    _memoryHrPolicies = policies
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(HR_POLICIES_STORAGE_KEY, JSON.stringify(policies))
        }
    } catch {
        /* ignore */
    }
}

export const getDepartmentShifts = () => {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(SHIFT_CONFIG_STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed) && parsed.length > 0) return parsed
            }
        }
    } catch {
        /* ignore */
    }
    if (_memoryDepartmentShifts && Array.isArray(_memoryDepartmentShifts) && _memoryDepartmentShifts.length > 0) {
        return _memoryDepartmentShifts
    }
    saveDepartmentShifts(DEFAULT_DEPARTMENT_SHIFTS)
    return DEFAULT_DEPARTMENT_SHIFTS
}

export const saveDepartmentShifts = (shifts) => {
    _memoryDepartmentShifts = shifts
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(SHIFT_CONFIG_STORAGE_KEY, JSON.stringify(shifts))
        }
    } catch {
        /* ignore */
    }
}

// ==========================================
// 8. AUTOMATIC LEAVE BALANCE & CARRY-FORWARD ENGINE
// ==========================================

/**
 * Calculates dynamic leave balance for an employee based on assigned HR policy,
 * approved utilized leaves, pending requests, opening balance, and carry-forward limits.
 */
export const calculateEmployeeLeaveBalance = (employeeId, academicYear = CURRENT_ACADEMIC_YEAR) => {
    const employee = ENTERPRISE_EMPLOYEES.find((e) => e.id === employeeId)
    const category = employee?.category === 'Academic' ? 'academic' : 'nonAcademic'
    const policies = getHrPolicies()[category]
    const allRequests = getLeaveRequests()

    // Filter requests for this employee in this academic year
    const empRequests = allRequests.filter(
        (r) => r.employeeId === employeeId && r.status !== 'Rejected'
    )

    // Opening balances (illustrative simulation based on carry-forward rules from previous year)
    const openingBalances = {
        CL: 3,
        SL: 4,
        EL: 5,
        ML: 2,
        CompOff: 1,
        MatL: 0,
        LOP: 0,
        PERM: 0,
    }

    const balanceBreakdown = policies.categories.map((cat) => {
        const opening = openingBalances[cat.code] || 0
        const annual = cat.annualEntitlement

        // Current month factor (October is month 5 of academic year June-May)
        const currentMonthIndex = 5
        const accrued = Number((cat.monthlyAccrual * currentMonthIndex).toFixed(1))

        let approvedDays = 0
        let pendingDays = 0

        if (cat.code === 'PERM') {
            approvedDays = empRequests.filter((r) => {
                const lt = String(r?.leaveType || r?.leaveCategory || r?.leaveTypeCode || '').toLowerCase()
                return (lt.includes('permission') || r.leaveTypeCode === 'PERM') && r.status === 'Approved'
            }).length

            pendingDays = empRequests.filter((r) => {
                const lt = String(r?.leaveType || r?.leaveCategory || r?.leaveTypeCode || '').toLowerCase()
                return (lt.includes('permission') || r.leaveTypeCode === 'PERM') && r.status === 'Pending'
            }).length
        } else {
            // Approved used days
            approvedDays = empRequests
                .filter((r) => {
                    const lt = String(r?.leaveType || r?.leaveTypeCode || '').toLowerCase()
                    return lt.includes(cat.name.toLowerCase()) && r.status === 'Approved'
                })
                .reduce((sum, r) => sum + Number(r.totalDays || 0), 0)

            // Pending days
            pendingDays = empRequests
                .filter((r) => {
                    const lt = String(r?.leaveType || r?.leaveTypeCode || '').toLowerCase()
                    return lt.includes(cat.name.toLowerCase()) && r.status === 'Pending'
                })
                .reduce((sum, r) => sum + Number(r.totalDays || 0), 0)
        }

        const totalAvailable = Math.max(0, opening + annual - approvedDays)
        const netAvailableAfterPending = Math.max(0, totalAvailable - pendingDays)

        // Eligible carry-forward if year-end occurred
        const eligibleCarryForward = cat.carryForwardAllowed
            ? Math.min(totalAvailable, cat.maxCarryForward)
            : 0

        return {
            code: cat.code,
            name: cat.name,
            openingBalance: opening,
            annualAllocation: annual,
            accrued,
            used: approvedDays,
            pending: pendingDays,
            availableBalance: totalAvailable,
            netAvailableAfterPending,
            carryForwardAllowed: cat.carryForwardAllowed,
            maxCarryForward: cat.maxCarryForward,
            eligibleCarryForward,
            utilizationPercentage: annual > 0 ? Math.min(100, Math.round((approvedDays / (opening + annual)) * 100)) : 0,
        }
    })

    const totalOpening = balanceBreakdown.reduce((sum, b) => sum + b.openingBalance, 0)
    const totalAllocated = balanceBreakdown.reduce((sum, b) => sum + b.annualAllocation, 0)
    const totalUsed = balanceBreakdown.reduce((sum, b) => sum + b.used, 0)
    const totalPending = balanceBreakdown.reduce((sum, b) => sum + b.pending, 0)
    const totalAvailable = balanceBreakdown.reduce((sum, b) => sum + b.availableBalance, 0)
    const totalCarryForward = balanceBreakdown.reduce((sum, b) => sum + b.eligibleCarryForward, 0)

    return {
        employeeId,
        employeeName: employee?.name || 'Employee',
        category: employee?.category || 'Academic',
        department: employee?.department || 'General',
        leaveYear: policies.leaveYear,
        summary: {
            openingBalance: totalOpening,
            annualAllocation: totalAllocated,
            used: totalUsed,
            pending: totalPending,
            availableBalance: totalAvailable,
            eligibleCarryForward: totalCarryForward,
        },
        categories: balanceBreakdown,
    }
}

// ==========================================
// 9. LEAVE APPROVAL & ATTENDANCE SYNCHRONIZER
// ==========================================

/**
 * Approves, rejects, or cancels a leave request with database transaction semantics.
 * Synchronizes attendance ledger so approved leaves reflect as 'On Leave'.
 */
export const canRoleDecideLeave = (role) => {
    const r = (role || '').toLowerCase().trim()
    return r === 'hr' || r === 'super-admin' || r.includes('human-resources')
}

export const updateLeaveRequestDecision = (requestId, decision, arg3, arg4, authorizedRole) => {
    let approverName = 'Approver'
    let remarks = ''

    if (typeof arg3 === 'string' && typeof arg4 === 'string') {
        if (arg4.startsWith('Dr.') || arg4 === 'Principal' || arg3.length > arg4.length + 15) {
            remarks = arg3.trim()
            approverName = arg4.trim()
        } else {
            approverName = arg3.trim()
            remarks = arg4.trim()
        }
    } else if (typeof arg3 === 'string') {
        remarks = arg3.trim()
    }

    // Role guard: Only HR and Super Admin can make accept/reject decisions
    const roleKey = (authorizedRole || '').toLowerCase().trim()
    if (decision === 'Approved' || decision === 'Rejected') {
        if (roleKey && roleKey !== 'hr' && roleKey !== 'super-admin' && !roleKey.includes('human-resources')) {
            throw new Error('Unauthorized: Only Human Resources (HR) is authorized to accept or reject leave applications. Department heads and leadership have view-only access.')
        }
    }

    if (decision === 'Rejected' && (!remarks || !remarks.trim())) {
        throw new Error('Rejection rationale is mandatory when rejecting a leave application.')
    }

    const requests = getLeaveRequests()
    const target = requests.find((r) => r.id === requestId)
    if (!target) return { success: false, message: 'Request not found.' }

    const oldStatus = target.status
    target.status = decision
    target.approverRemarks = remarks || target.approverRemarks
    target.reviewedBy = approverName
    target.reviewRemarks = remarks

    const nowStr = new Date().toLocaleString('en-GB')
    target.approvalHistory = [
        ...(target.approvalHistory || []),
        {
            action: decision,
            actor: approverName || 'Approver',
            timestamp: nowStr,
            remarks: remarks || '',
        },
    ]

    saveLeaveRequests(requests)

    const attendanceRecords = getAttendanceRecords()

    if (decision === 'Approved') {
        const isPerm = target.leaveTypeCode === 'PERM' || (target.leaveCategory || '').toLowerCase().includes('permission')
        const updatedAttendance = attendanceRecords.map((att) => {
            if (att.employeeId === target.employeeId) {
                if (isPerm) {
                    return {
                        ...att,
                        status: att.status === 'Absent' ? 'Present' : att.status,
                        remarks: `Approved Permission: ${target.permissionHours || 2}h (${target.permissionSession || 'Morning'}). ${remarks || ''}`.trim(),
                        leaveRequestId: target.id,
                    }
                }
                return {
                    ...att,
                    status: 'On Leave',
                    remarks: `Approved: ${target.leaveCategory} (Ref: ${target.id}). ${remarks || ''}`.trim(),
                    leaveRequestId: target.id,
                }
            }
            return att
        })
        saveAttendanceRecords(updatedAttendance)
    } else if ((oldStatus === 'Approved' || target.status === 'Cancelled') && (decision === 'Cancelled' || decision === 'Rejected')) {
        const updatedAttendance = attendanceRecords.map((att) => {
            if (att.employeeId === target.employeeId && (att.status === 'On Leave' || att.leaveRequestId === target.id)) {
                return {
                    ...att,
                    status: 'Present',
                    remarks: 'Leave cancelled/reversed. Restored to regular shift.',
                    leaveRequestId: null,
                }
            }
            return att
        })
        saveAttendanceRecords(updatedAttendance)
    }

    return {
        success: true,
        request: target,
        ledger: getAttendanceRecords(),
        message: `Leave request ${requestId} marked as ${decision}.`
    }
}

// ==========================================
// 10. ROLE-BASED ACCESS & PERMISSION RESOLVERS
// ==========================================

/**
 * Returns authorized attendance records based on authenticated user role and email.
 */
export const FULL_ACCESS_MANAGEMENT_ROLES = [
    'director',
    'principal',
    'super-admin',
    'admin',
    'hr',
    'management',
    'prm',
    'joint-director',
    'joint-director-assistant',
    'joint-director-audit'
]

export const getAuthorizedAttendanceRecords = (userRole, departmentOrEmail, employeeId) => {
    // The server already scopes attendance to what the signed-in user may see.
    if (isAttendanceLeaveApiMode()) return _apiAttendance
    const allRecords = getAttendanceRecords()
    const normalizedRole = (userRole || '').trim().toLowerCase()
    const normalizedArg2 = (departmentOrEmail || '').trim().toLowerCase()

    if (FULL_ACCESS_MANAGEMENT_ROLES.includes(normalizedRole)) {
        return allRecords
    }

    if (normalizedRole === 'coordinator' || normalizedRole === 'academic_head') {
        return allRecords.filter((r) => r.category === 'Academic' || r.department.includes('Academic') || r.employeeId === employeeId)
    }

    const departmentHeadMap = {
        'stationery-store-manager': 'Stores & Procurement',
        'transport-manager': 'Transport & Fleet Logistics',
        'account-head': 'Finance & Accounts',
        'it-support-manager': 'IT Support & Systems',
        'gatekeeper-manager': 'Campus Security & Access Control',
        'housekeeping-manager': 'Facilities & Campus Sanitation',
        'maintenance-manager': 'Campus Infrastructure & Maintenance',
        'maintenancemanager': 'Campus Infrastructure & Maintenance',
        'canteen-manager': 'Dining & Nutrition (Café)',
    }

    const assignedDept = departmentHeadMap[normalizedRole]
    if (assignedDept) {
        return allRecords.filter((r) => r.department === assignedDept)
    }

    const targetEmpId = employeeId || ENTERPRISE_EMPLOYEES.find(
        (e) => e.id === employeeId || e.email.toLowerCase() === normalizedArg2 || (e.roleKey === normalizedRole && (!employeeId || e.id === employeeId))
    )?.id

    if (targetEmpId) {
        return allRecords.filter((r) => r.employeeId === targetEmpId)
    }

    return allRecords.slice(0, 1)
}

/**
 * Returns authorized subordinate leave requests for review/approval.
 */
export const getAuthorizedReceivedLeaveRequests = (userRole, userEmail) => {
    if (isAttendanceLeaveApiMode()) return _apiLeaveRequests.filter((r) => !r.isMine)
    const allRequests = getLeaveRequests()
    const normalizedRole = (userRole || '').trim().toLowerCase()

    // 1. Management & Full-Access Roles: All subordinate requests
    if (FULL_ACCESS_MANAGEMENT_ROLES.includes(normalizedRole)) {
        return allRequests
    }

    // 2. Principal: All academic leave requests + school staff
    if (normalizedRole === 'principal') {
        return allRequests.filter(
            (r) => r.category === 'Academic' || r.approverRole === 'principal'
        )
    }

    // 3. Coordinator: Teacher leave requests
    if (normalizedRole === 'coordinator') {
        return allRequests.filter(
            (r) => r.submitterRole === 'teacher' || r.approverRole === 'coordinator'
        )
    }

    // 4. Department Heads: Subordinates in their department
    const deptHeadMap = {
        'transport-manager': 'Transport & Fleet Logistics',
        'stationery-store-manager': 'Stores & Procurement',
        'gatekeeper-manager': 'Campus Security & Access Control',
        'it-support-manager': 'IT Support & Systems',
        'housekeeping-manager': 'Facilities & Campus Sanitation',
        'maintenance-manager': 'Campus Infrastructure & Maintenance',
        'maintenancemanager': 'Campus Infrastructure & Maintenance',
        'canteen-manager': 'Dining & Nutrition (Café)',
        'account-head': 'Finance & Accounts',
    }

    const dept = deptHeadMap[normalizedRole]
    if (dept) {
        return allRequests.filter(
            (r) => r.department === dept && r.submitterRole !== normalizedRole
        )
    }

    // 5. Individual employee: No received requests (only submit own)
    return []
}

/**
 * Returns employee's own submitted leave requests.
 */
export const getMyLeaveRequests = (userRoleOrId, userEmail) => {
    if (isAttendanceLeaveApiMode()) return _apiLeaveRequests.filter((r) => r.isMine)
    const allRequests = getLeaveRequests()
    const input = (userRoleOrId || '').trim()

    // If direct employee ID passed (e.g. 'EMP-TCH-006')
    if (input.startsWith('EMP-')) {
        return allRequests.filter((r) => r.employeeId === input)
    }

    const normalizedEmail = (userEmail || '').trim().toLowerCase()
    const currentEmp = ENTERPRISE_EMPLOYEES.find(
        (e) => e.email.toLowerCase() === normalizedEmail || e.roleKey === input.toLowerCase()
    )

    if (currentEmp) {
        return allRequests.filter((r) => r.employeeId === currentEmp.id)
    }

    return allRequests.filter((r) => r.submitterRole === input)
}

// ==========================================
// 11. CONVENIENCE ALIASES & EXPORTED UTILITIES
// ==========================================

export const DEPARTMENT_SHIFTS = DEFAULT_DEPARTMENT_SHIFTS
export const SEED_ATTENDANCE_LEDGER = []
export const SEED_LEAVE_REQUESTS = INITIAL_LEAVE_REQUESTS

export const calculateOverviewKPIs = (records, leaves, totalCount) => {
    const recordList = records || []
    const leaveList = leaves || []
    const totalEmployees = totalCount || recordList.length
    const presentToday = recordList.filter((r) => r.status === 'Present').length
    const absentToday = recordList.filter((r) => r.status === 'Absent').length
    const onLeaveToday = recordList.filter((r) => r.status === 'On Leave').length
    const lateArrivals = recordList.filter((r) => r.status === 'Late Arrival' || r.lateDurationMinutes > 0).length
    const earlyDepartures = recordList.filter((r) => r.status === 'Early Departure' || r.earlyDepartureMinutes > 0).length
    const pendingLeaveRequests = leaveList.filter((r) => r.status === 'Pending').length
    const approvedLeaveRequests = leaveList.filter((r) => r.status === 'Approved').length
    const presentPercentage = totalEmployees > 0 ? Number(((presentToday / totalEmployees) * 100).toFixed(1)) : 0
    const latePercentage = totalEmployees > 0 ? Number(((lateArrivals / totalEmployees) * 100).toFixed(1)) : 0

    return {
        totalEmployees,
        presentToday,
        presentPercentage,
        absentToday,
        onLeaveToday,
        lateArrivals,
        latePercentage,
        earlyDepartures,
        pendingLeaveRequests,
        approvedLeaveRequests,
    }
}

export const getPolicyForCategory = (category) => {
    const policies = getHrPolicies() || DEFAULT_HR_POLICIES
    const isNonAcad = (category || '').toLowerCase().includes('non')
    return isNonAcad
        ? (policies.nonAcademic || DEFAULT_HR_POLICIES.nonAcademic)
        : (policies.academic || DEFAULT_HR_POLICIES.academic)
}

export const submitLeaveRequest = (data) => {
    const category = String(data.leaveType || data.leaveCategory || 'Casual Leave').trim()
    const isPermission = category.toLowerCase().includes('permission')

    if (isPermission) {
        const hours = Number(data.permissionHours || data.totalHours || (data.totalDays ? data.totalDays * 8 : 1))
        if (hours > 2) {
            throw new Error('Permission request cannot exceed a maximum of 2 hours as per institutional HR policy. For extended absence, please apply for Half Day Casual Leave.')
        }
    }

    const requests = getLeaveRequests()
    const newId = `LR-${new Date().getFullYear()}-${String(requests.length + 1).padStart(3, '0')}`
    const newReq = {
        id: newId,
        employeeId: data.employeeId,
        employeeName: data.employeeName,
        department: data.department,
        designation: data.designation,
        leaveCategory: category,
        leaveTypeCode: data.leaveTypeCode || (isPermission ? 'PERM' : 'CL'),
        fromDate: data.startDate || data.fromDate,
        toDate: data.endDate || data.toDate,
        totalDays: isPermission ? 0 : (data.totalDays || (data.isHalfDay ? 0.5 : 1)),
        permissionHours: isPermission ? Math.min(2, Number(data.permissionHours || data.totalHours || 1)) : null,
        isHalfDay: Boolean(data.isHalfDay),
        reason: data.reason || '',
        appliedOn: new Date().toLocaleDateString('en-GB'),
        status: 'Pending',
        documentName: data.documentName || null,
        approverRemarks: '',
        approvalHistory: [
            {
                action: 'Submitted',
                actor: data.employeeName,
                timestamp: new Date().toLocaleString('en-GB'),
                remarks: 'Initial application submitted',
            },
        ],
    }
    const updated = [newReq, ...requests]
    saveLeaveRequests(updated)
    return newReq
}

export const cancelLeaveRequest = (requestId, remarks) => {
    if (isAttendanceLeaveApiMode()) {
        return {
            success: false,
            message: 'A filed leave request cannot be cancelled on the server. Ask the approver to reject it instead.',
            request: _apiLeaveRequests.find((r) => r.id === requestId) || null,
            ledger: _apiAttendance,
        }
    }
    const res = updateLeaveRequestDecision(requestId, 'Cancelled', 'Employee', remarks)
    const requests = getLeaveRequests()
    const target = requests.find((r) => r.id === requestId)
    const ledger = getAttendanceRecords()
    return {
        success: res.success,
        request: target,
        ledger,
    }
}



// ==========================================
// 12. ATTENDANCE REGULARIZATION & OVERRIDE LEDGER
// ==========================================

export const CORRECTION_REQUESTS_STORAGE_KEY = 'schoolerp-attendance-corrections-v1'
export const STUDENT_ATTENDANCE_STORAGE_KEY = 'schoolerp-student-attendance-v1'

export const INITIAL_CORRECTION_REQUESTS = [
    {
        id: 'CORR-2026-001',
        employeeId: 'EMP-TCH-003',
        employeeName: 'Rajesh Kulkarni',
        department: 'Academics & Teaching',
        designation: 'Senior Faculty - Mathematics',
        attendanceDate: '31-10-2026',
        requestType: 'MISSING_PUNCH', // 'MISSING_PUNCH' | 'MACHINE_ERROR' | 'ON_DUTY' | 'INCORRECT_SHIFT'
        requestedInTime: '08:30 AM',
        requestedOutTime: '03:45 PM',
        shiftName: 'Academic Morning Shift',
        reason: 'Biometric thumb scanner failed at Staff Room DEV-ESSL-02 upon arrival; reported to HOD.',
        status: 'Pending', // 'Pending' | 'Approved' | 'Rejected'
        appliedOn: '31-10-2026 09:15 AM',
        approverRole: null,
        approverName: null,
        approvedAt: null,
        approverRemarks: null,
        originalSnapshot: {
            status: 'Late Arrival',
            checkInTime: '08:48 AM',
            checkOutTime: '03:45 PM',
            source: 'BIOMETRIC_DEVICE',
        },
    },
    {
        id: 'CORR-2026-002',
        employeeId: 'EMP-STR-001',
        employeeName: 'Murugan P',
        department: 'Stores & Procurement',
        designation: 'Stores and Stationery Manager',
        attendanceDate: '30-10-2026',
        requestType: 'ON_DUTY',
        requestedInTime: '09:00 AM',
        requestedOutTime: '05:30 PM',
        shiftName: 'Warehouse Operations Shift',
        reason: 'Vendor warehouse visit for stationery bulk purchase verification and dispatch inspection.',
        status: 'Approved',
        appliedOn: '30-10-2026 04:00 PM',
        approverRole: 'principal',
        approverName: 'Dr. Ramanathan K (Principal)',
        approvedAt: '30-10-2026 05:15 PM',
        approverRemarks: 'Approved against verified Material Request note #MR-2026-042.',
        originalSnapshot: {
            status: 'Absent',
            checkInTime: '--:--',
            checkOutTime: '--:--',
            source: 'BIOMETRIC_DEVICE',
        },
    },
    {
        id: 'CORR-2026-003',
        employeeId: 'EMP-DRV-001',
        employeeName: 'Ramesh Yadav',
        department: 'Transport & Fleet Logistics',
        designation: 'Senior Route Driver - Route 4',
        attendanceDate: '29-10-2026',
        requestType: 'MACHINE_ERROR',
        requestedInTime: '06:30 AM',
        requestedOutTime: '05:00 PM',
        shiftName: 'Fleet Dual-Route Split Shift',
        reason: 'Transport depot device DEV-ESSL-04 rebooted during morning bus departure.',
        status: 'Approved',
        appliedOn: '29-10-2026 07:30 AM',
        approverRole: 'transport_manager',
        approverName: 'Suresh Patil (Transport Manager)',
        approvedAt: '29-10-2026 08:00 AM',
        approverRemarks: 'Confirmed route dispatch log #RT-04 departure at 06:32 AM.',
        originalSnapshot: {
            status: 'Missing Out-Punch',
            checkInTime: '06:30 AM',
            checkOutTime: '--:--',
            source: 'BIOMETRIC_DEVICE',
        },
    },
]

let _memoryCorrectionRequests = null

export const getCorrectionRequests = () => {
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(CORRECTION_REQUESTS_STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed) && parsed.length > 0) return parsed
            }
        }
    } catch {
        /* ignore */
    }
    if (_memoryCorrectionRequests && Array.isArray(_memoryCorrectionRequests)) {
        return _memoryCorrectionRequests
    }
    _memoryCorrectionRequests = [...INITIAL_CORRECTION_REQUESTS]
    saveCorrectionRequests(_memoryCorrectionRequests)
    return _memoryCorrectionRequests
}

export const saveCorrectionRequests = (requests) => {
    _memoryCorrectionRequests = requests
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(CORRECTION_REQUESTS_STORAGE_KEY, JSON.stringify(requests))
        }
    } catch {
        /* ignore */
    }
}

export const submitAttendanceRegularization = (data) => {
    const requests = getCorrectionRequests()
    const newId = `CORR-${new Date().getFullYear()}-${String(requests.length + 1).padStart(3, '0')}`
    const newReq = {
        id: newId,
        employeeId: data.employeeId,
        employeeName: data.employeeName,
        department: data.department || 'Academics & Teaching',
        designation: data.designation || 'Staff Member',
        attendanceDate: data.attendanceDate || data.date,
        requestType: data.requestType || 'MISSING_PUNCH',
        requestedInTime: data.requestedInTime || '08:30 AM',
        requestedOutTime: data.requestedOutTime || '03:45 PM',
        shiftName: data.shiftName || 'Standard Shift',
        reason: data.reason || 'Attendance regularization submitted.',
        status: 'Pending',
        appliedOn: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        approverRole: null,
        approverName: null,
        approvedAt: null,
        approverRemarks: null,
        originalSnapshot: data.originalSnapshot || {
            status: 'Missing Out-Punch',
            checkInTime: data.requestedInTime || '08:30 AM',
            checkOutTime: '--:--',
            source: 'BIOMETRIC_DEVICE',
        },
    }
    const updated = [newReq, ...requests]
    saveCorrectionRequests(updated)
    return newReq
}

export const approveAttendanceRegularization = (correctionId, approverRole, approverName, remarks) => {
    const requests = getCorrectionRequests()
    const target = requests.find((r) => r.id === correctionId)
    if (!target) throw new Error(`Correction request ${correctionId} not found.`)

    target.status = 'Approved'
    target.approverRole = approverRole || 'supervisor'
    target.approverName = approverName || 'Approver'
    target.approvedAt = new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    target.approverRemarks = remarks || 'Approved by supervisor.'
    saveCorrectionRequests(requests)

    // Synchronize into attendance ledger
    const ledger = getAttendanceRecords()
    const recordIndex = ledger.findIndex(
        (r) => r.employeeId === target.employeeId && r.date === target.attendanceDate
    )

    if (recordIndex >= 0) {
        const current = ledger[recordIndex]
        const historyEntry = {
            originalStatus: current.status,
            originalCheckIn: current.checkInTime,
            originalCheckOut: current.checkOutTime,
            reason: target.reason,
            authorizedBy: target.approverName,
            timestamp: target.approvedAt,
            changeSource: 'REGULARIZED',
        }

        ledger[recordIndex] = {
            ...current,
            checkInTime: target.requestedInTime,
            checkOutTime: target.requestedOutTime,
            status: 'Present',
            lateDurationMinutes: 0,
            lateFormatted: '0m',
            earlyDepartureMinutes: 0,
            earlyFormatted: '0m',
            source: 'REGULARIZED',
            overrideHistory: [historyEntry, ...(current.overrideHistory || [])],
        }
    } else {
        const emp = ENTERPRISE_EMPLOYEES.find((e) => e.id === target.employeeId)
        const historyEntry = {
            originalStatus: 'Missing Punch',
            originalCheckIn: '--:--',
            originalCheckOut: '--:--',
            reason: target.reason,
            authorizedBy: target.approverName,
            timestamp: target.approvedAt,
            changeSource: 'REGULARIZED',
        }
        ledger.unshift({
            id: `ATT-REG-${Date.now()}`,
            employeeId: target.employeeId,
            employeeName: target.employeeName || emp?.name || 'Employee',
            department: target.department || emp?.department || 'General',
            category: emp?.category || 'Academic',
            designation: target.designation || emp?.designation || 'Staff',
            date: target.attendanceDate,
            checkInTime: target.requestedInTime,
            checkOutTime: target.requestedOutTime,
            workingHours: '7h 15m',
            lateDurationMinutes: 0,
            lateFormatted: '0m',
            earlyDepartureMinutes: 0,
            earlyFormatted: '0m',
            shiftName: target.shiftName || 'Standard Shift',
            status: 'Present',
            source: 'REGULARIZED',
            overrideHistory: [historyEntry],
        })
    }
    saveAttendanceRecords(ledger)

    return { success: true, request: target }
}

export const rejectAttendanceRegularization = (correctionId, approverRole, approverName, remarks) => {
    if (!remarks || !remarks.trim()) {
        throw new Error('Rejection remarks are mandatory.')
    }
    const requests = getCorrectionRequests()
    const target = requests.find((r) => r.id === correctionId)
    if (!target) throw new Error(`Correction request ${correctionId} not found.`)

    target.status = 'Rejected'
    target.approverRole = approverRole || 'supervisor'
    target.approverName = approverName || 'Approver'
    target.approvedAt = new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    target.approverRemarks = remarks.trim()
    saveCorrectionRequests(requests)

    return { success: true, request: target }
}

export const directAdminAttendanceOverride = (
    param1,
    dateArg,
    newCheckInTimeArg,
    newCheckOutTimeArg,
    newStatusArg,
    reasonArg,
    authorizedByNameArg
) => {
    let recordId, employeeId, date, newCheckInTime, newCheckOutTime, newStatus, reason, authorizedByRole, authorizedByName
    if (typeof param1 === 'object' && param1 !== null) {
        ({
            recordId,
            employeeId,
            date,
            newCheckInTime,
            newCheckOutTime,
            newStatus,
            reason,
            authorizedByRole,
            authorizedByName,
        } = param1)
    } else {
        employeeId = param1
        date = dateArg
        newCheckInTime = newCheckInTimeArg
        newCheckOutTime = newCheckOutTimeArg
        newStatus = newStatusArg
        reason = reasonArg
        authorizedByName = authorizedByNameArg
    }

    if (!reason || !reason.trim()) {
        throw new Error('Audit justification reason is mandatory for manual override.')
    }
    const ledger = getAttendanceRecords()
    const index = ledger.findIndex((r) => r.id === recordId || (r.employeeId === employeeId && r.date === date))

    const auditEntry = {
        originalStatus: index >= 0 ? ledger[index].status : 'Absent',
        originalCheckIn: index >= 0 ? ledger[index].checkInTime : '--:--',
        originalCheckOut: index >= 0 ? ledger[index].checkOutTime : '--:--',
        reason: reason.trim(),
        authorizedBy: authorizedByName || authorizedByRole || 'Administrator',
        timestamp: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        changeSource: 'MANUAL_OVERRIDE',
    }

    if (index >= 0) {
        ledger[index] = {
            ...ledger[index],
            checkInTime: newCheckInTime || ledger[index].checkInTime,
            checkOutTime: newCheckOutTime || ledger[index].checkOutTime,
            status: newStatus || ledger[index].status,
            remarks: `Admin Override: ${reason.trim()}`,
            source: 'MANUAL_OVERRIDE',
            overrideHistory: [auditEntry, ...(ledger[index].overrideHistory || [])],
        }
    } else {
        // Create new overridden record
        const emp = ENTERPRISE_EMPLOYEES.find((e) => e.id === employeeId)
        ledger.unshift({
            id: recordId || `ATT-MAN-${Date.now()}`,
            employeeId,
            employeeName: emp?.name || 'Employee',
            department: emp?.department || 'General',
            category: emp?.category || 'Academic',
            designation: emp?.designation || 'Staff',
            date,
            checkInTime: newCheckInTime || '08:30 AM',
            checkOutTime: newCheckOutTime || '03:45 PM',
            workingHours: '7h 15m',
            lateDurationMinutes: 0,
            lateFormatted: '0m',
            earlyDepartureMinutes: 0,
            earlyFormatted: '0m',
            shiftName: 'Standard Shift',
            status: newStatus || 'Present',
            remarks: `Admin Override: ${reason.trim()}`,
            source: 'MANUAL_OVERRIDE',
            overrideHistory: [auditEntry],
        })
    }
    const updatedRecord = index >= 0 ? ledger[index] : ledger[0]
    saveAttendanceRecords(ledger)
    return { success: true, ...updatedRecord, record: updatedRecord, ledger }
}

export const getAuthorizedCorrectionRequests = (userRole, userEmail) => {
    const all = getCorrectionRequests()
    const normalizedRole = (userRole || '').toLowerCase()

    // Org-wide leadership and HR see all
    if (
        normalizedRole.includes('admin') ||
        normalizedRole.includes('super') ||
        normalizedRole.includes('director') ||
        normalizedRole.includes('principal') ||
        normalizedRole.includes('hr')
    ) {
        return all
    }

    // Managers/HODs see department
    const managerEmp = ENTERPRISE_EMPLOYEES.find((e) => e.email === userEmail || e.roleKey === normalizedRole)
    if (managerEmp && (normalizedRole.includes('manager') || normalizedRole.includes('coordinator') || normalizedRole.includes('head'))) {
        return all.filter((r) => r.department === managerEmp.department)
    }

    // Individual employee
    return all.filter((r) => r.employeeId === managerEmp?.id || (userEmail && r.employeeName === managerEmp?.name))
}

// ==========================================
// 13. STUDENT CLASS ATTENDANCE ENGINE
// ==========================================

export const INITIAL_STUDENT_ROSTERS = []

let _memoryStudentRoster = null

export const getStudentAttendanceRecords = (className, section) => {
    // Never auto-seed INITIAL_STUDENT_ROSTERS. Class attendance uses LiveClassAttendance + /attendance.
    if (Array.isArray(_memoryStudentRoster)) {
        return filterStudentRoster(_memoryStudentRoster, className, section)
    }
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(STUDENT_ATTENDANCE_STORAGE_KEY)
        }
    } catch {
        /* ignore */
    }
    _memoryStudentRoster = []
    return []
}

const filterStudentRoster = (list, className, section) => {
    let result = list
    if (className && className !== 'all') {
        result = result.filter((s) => String(s.className) === String(className))
    }
    if (section && section !== 'all') {
        result = result.filter((s) => s.section.toUpperCase() === section.toUpperCase())
    }
    return result
}

export const getAllStudentAttendanceRecords = () => {
    if (Array.isArray(_memoryStudentRoster)) return _memoryStudentRoster
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(STUDENT_ATTENDANCE_STORAGE_KEY)
        }
    } catch {
        /* ignore */
    }
    _memoryStudentRoster = []
    return []
}

export const saveStudentAttendanceRecords = (records) => {
    _memoryStudentRoster = records
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STUDENT_ATTENDANCE_STORAGE_KEY, JSON.stringify(records))
        }
    } catch {
        /* ignore */
    }
}

export const updateStudentAttendanceStatus = (studentId, status, remarks) => {
    const all = getAllStudentAttendanceRecords()
    const updated = all.map((s) => {
        if (s.id === studentId || s.studentId === studentId) {
            return {
                ...s,
                status,
                remarks: remarks !== undefined ? remarks : s.remarks,
                markedTimestamp: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
        }
        return s
    })
    saveStudentAttendanceRecords(updated)
    return updated
}

export const markAllStudentAttendance = (className, section, status = 'Present', markedBy = '') => {
    const all = getAllStudentAttendanceRecords()
    const updated = all.map((s) => {
        const matchClass = !className || className === 'all' || String(s.className) === String(className)
        const matchSection = !section || section === 'all' || (s.section && s.section.toUpperCase() === section.toUpperCase())
        if (matchClass && matchSection) {
            return {
                ...s,
                status,
                markedBy: markedBy || s.markedBy,
                markedTimestamp: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            }
        }
        return s
    })
    saveStudentAttendanceRecords(updated)
    return updated
}

// ==========================================
// 14. CENTRALIZED LEAVE LEDGER & CARRY-FORWARD ENGINE
// ==========================================

export const INITIAL_LEAVE_LEDGER_TRANSACTIONS = []

let _memoryLeaveLedger = null

export const getLeaveLedger = (employeeId = null, leaveYear = null) => {
    let transactions = []
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(LEAVE_LEDGER_STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed) && parsed.length > 0) {
                    transactions = parsed
                }
            }
        }
    } catch {
        /* ignore */
    }

    if (transactions.length === 0) {
        if (_memoryLeaveLedger && Array.isArray(_memoryLeaveLedger) && _memoryLeaveLedger.length > 0) {
            transactions = _memoryLeaveLedger
        } else {
            transactions = []
            saveLeaveLedger(transactions)
        }
    }

    if (employeeId) {
        transactions = transactions.filter((t) => t.employeeId === employeeId)
    }
    if (leaveYear) {
        transactions = transactions.filter((t) => t.leaveYear === leaveYear)
    }

    return transactions
}

export const saveLeaveLedger = (transactions) => {
    _memoryLeaveLedger = transactions
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(LEAVE_LEDGER_STORAGE_KEY, JSON.stringify(transactions))
        }
    } catch {
        /* ignore */
    }
}

export const addLedgerTransaction = (tx) => {
    const all = getLeaveLedger()
    const newTx = {
        id: tx.id || `TX-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: tx.timestamp || new Date().toLocaleString('en-GB'),
        ...tx
    }
    all.unshift(newTx)
    saveLeaveLedger(all)
    return newTx
}

/**
 * Calculates working days between two dates, excluding Sundays, 2nd & 4th Saturdays, and holidays.
 */
export const calculateWorkingDays = (startDateStr, endDateStr, isHalfDay = false) => {
    if (!startDateStr || !endDateStr) return 0
    if (isHalfDay) return 0.5

    const parseDate = (dStr) => {
        if (!dStr) return null
        const parts = String(dStr).trim().split(/[-/]/)
        if (parts.length === 3) {
            if (parts[0].length === 4) return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
            if (parts[2].length === 4) return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]))
        }
        return new Date(dStr)
    }

    const start = parseDate(startDateStr)
    const end = parseDate(endDateStr)
    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) return 0

    let workingDays = 0
    const current = new Date(start)

    while (current <= end) {
        const dayOfWeek = current.getDay() // 0 = Sunday, 6 = Saturday
        if (dayOfWeek === 0) {
            current.setDate(current.getDate() + 1)
            continue
        }

        if (dayOfWeek === 6) {
            const dateNum = current.getDate()
            const isSecondSat = dateNum >= 8 && dateNum <= 14
            const isFourthSat = dateNum >= 22 && dateNum <= 28
            if (isSecondSat || isFourthSat) {
                current.setDate(current.getDate() + 1)
                continue
            }
        }

        const dayMonth = `${String(current.getDate()).padStart(2, '0')}-${String(current.getMonth() + 1).padStart(2, '0')}`
        const institutionalHolidays = ['02-10', '15-08', '26-01', '25-12', '01-01', '01-05']
        if (institutionalHolidays.includes(dayMonth)) {
            current.setDate(current.getDate() + 1)
            continue
        }

        workingDays += 1
        current.setDate(current.getDate() + 1)
    }

    return workingDays === 0 ? 1 : workingDays
}

/**
 * Previews carry-forward calculations at end of leave year.
 */
export const previewCarryForward = ({ staffCategory = 'Academic', sourceYear = '2025-2026', targetYear = '2026-2027' }) => {
    const employees = ENTERPRISE_EMPLOYEES.filter((e) => e.category === staffCategory)
    const existingTransactions = getLeaveLedger()
    const results = []

    employees.forEach((emp) => {
        const balance = calculateEmployeeLeaveBalance(emp.id, sourceYear)
        balance.categories.forEach((cat) => {
            const alreadyProcessed = existingTransactions.some(
                (t) =>
                    t.employeeId === emp.id &&
                    t.leaveTypeCode === cat.code &&
                    (t.sourceYear === sourceYear || t.referenceId?.includes(sourceYear) || (t.leaveYear === targetYear && t.transactionType === 'Carry-Forward Credit'))
            )

            const remaining = cat.availableBalance
            const allowed = Boolean(cat.carryForwardAllowed)
            const maxCap = cat.maxCarryForward || 0
            const eligibleCarryForward = allowed ? Math.min(remaining, maxCap) : 0
            const expiringDays = allowed ? Math.max(0, remaining - eligibleCarryForward) : remaining

            results.push({
                employeeId: emp.id,
                employeeName: emp.name,
                department: emp.department,
                staffCategory,
                leaveTypeCode: cat.code,
                leaveTypeName: cat.name,
                remainingBalance: remaining,
                carryForwardAllowed: allowed,
                maxLimit: maxCap,
                eligibleCarryForward,
                expiringDays,
                sourceYear,
                targetYear,
                alreadyProcessed
            })
        })
    })

    return results
}

/**
 * Idempotently executes carry-forward calculations at end of leave year.
 */
export const executeCarryForward = ({ staffCategory = 'Academic', sourceYear = '2025-2026', targetYear = '2026-2027', performedBy = 'HR Administrator' }) => {
    const preview = previewCarryForward({ staffCategory, sourceYear, targetYear })
    const ledger = getLeaveLedger()
    const nowTimestamp = new Date().toLocaleString('en-GB')
    let processedCount = 0
    let skippedCount = 0

    preview.forEach((item) => {
        if (item.alreadyProcessed) {
            skippedCount++
            return
        }

        if (item.eligibleCarryForward > 0) {
            const txCredit = {
                id: `TX-CF-${item.employeeId}-${item.leaveTypeCode}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                employeeId: item.employeeId,
                employeeName: item.employeeName,
                department: item.department,
                leaveTypeCode: item.leaveTypeCode,
                leaveTypeName: item.leaveTypeName,
                leaveYear: targetYear,
                sourceYear,
                targetYear,
                transactionType: 'Carry-Forward Credit',
                creditedDays: item.eligibleCarryForward,
                debitedDays: 0,
                carryForwardDays: item.eligibleCarryForward,
                expiredDays: item.expiringDays,
                referenceId: `CF-${sourceYear}-${targetYear}`,
                performedBy,
                timestamp: nowTimestamp,
                remarks: `Carry-forward from ${sourceYear}: credited ${item.eligibleCarryForward} days (max cap ${item.maxLimit}), expired ${item.expiringDays} days.`
            }
            ledger.unshift(txCredit)
            processedCount++
        } else if (item.expiringDays > 0) {
            const txExp = {
                id: `TX-EXP-${item.employeeId}-${item.leaveTypeCode}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                employeeId: item.employeeId,
                employeeName: item.employeeName,
                department: item.department,
                leaveTypeCode: item.leaveTypeCode,
                leaveTypeName: item.leaveTypeName,
                leaveYear: sourceYear,
                sourceYear,
                targetYear,
                transactionType: 'Leave Expiry',
                creditedDays: 0,
                debitedDays: item.expiringDays,
                carryForwardDays: 0,
                expiredDays: item.expiringDays,
                referenceId: `EXP-${sourceYear}`,
                performedBy,
                timestamp: nowTimestamp,
                remarks: `Year-end expiry: ${item.expiringDays} days lapsed as per ${staffCategory} leave policy.`
            }
            ledger.unshift(txExp)
            processedCount++
        } else {
            const txClose = {
                id: `TX-CLO-${item.employeeId}-${item.leaveTypeCode}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                employeeId: item.employeeId,
                employeeName: item.employeeName,
                department: item.department,
                leaveTypeCode: item.leaveTypeCode,
                leaveTypeName: item.leaveTypeName,
                leaveYear: sourceYear,
                sourceYear,
                targetYear,
                transactionType: 'Year-End Closure',
                creditedDays: 0,
                debitedDays: 0,
                carryForwardDays: 0,
                expiredDays: 0,
                referenceId: `CLO-${sourceYear}`,
                performedBy,
                timestamp: nowTimestamp,
                remarks: `Year-end closure: 0 days to carry forward or expire.`
            }
            ledger.unshift(txClose)
            processedCount++
        }
    })

    saveLeaveLedger(ledger)

    recordAuditLog({
        actorName: performedBy,
        module: 'Attendance & Leave',
        action: 'EXECUTE_CARRY_FORWARD',
        entityId: `CF-${staffCategory}-${sourceYear}-${targetYear}`,
        previousState: `${sourceYear} Balances`,
        newState: `${targetYear} Carry-Forward Applied`,
        remarks: `Executed carry-forward for ${staffCategory} staff. Processed: ${processedCount}, Skipped: ${skippedCount}.`
    })

    return {
        success: true,
        processedCount,
        skippedCount,
        totalItems: preview.length,
        message: `Carry-forward completed for ${staffCategory} staff. ${processedCount} records processed, ${skippedCount} skipped (already processed).`
    }
}

/**
 * HR Adjustment for employee leave balances.
 */
export const adjustEmployeeLeaveBalance = ({ employeeId, leaveTypeCode, adjustmentType = 'CREDIT', days = 1, remarks = '', performedBy = 'HR Administrator' }) => {
    const employee = ENTERPRISE_EMPLOYEES.find((e) => e.id === employeeId)
    if (!employee) throw new Error('Employee not found.')
    const numDays = Number(days)
    if (isNaN(numDays) || numDays <= 0) throw new Error('Valid number of days required.')
    if (!remarks || !remarks.trim()) throw new Error('Adjustment remarks / audit reason are mandatory.')

    const ledger = getLeaveLedger()
    const nowTimestamp = new Date().toLocaleString('en-GB')
    const tx = {
        id: `TX-ADJ-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        employeeId,
        employeeName: employee.name,
        department: employee.department,
        leaveTypeCode,
        leaveTypeName: leaveTypeCode,
        leaveYear: CURRENT_ACADEMIC_YEAR,
        transactionType: 'HR Adjustment',
        creditedDays: adjustmentType === 'CREDIT' ? numDays : 0,
        debitedDays: adjustmentType === 'DEBIT' ? numDays : 0,
        carryForwardDays: 0,
        expiredDays: 0,
        referenceId: `HR-ADJ-${Date.now()}`,
        performedBy,
        timestamp: nowTimestamp,
        remarks: `${adjustmentType === 'CREDIT' ? 'Credit' : 'Debit'} adjustment: ${numDays} days. Reason: ${remarks.trim()}`
    }

    ledger.unshift(tx)
    saveLeaveLedger(ledger)

    recordAuditLog({
        actorName: performedBy,
        module: 'Attendance & Leave',
        action: 'LEAVE_BALANCE_ADJUSTMENT',
        entityId: employeeId,
        previousState: 'Balance',
        newState: `${adjustmentType} ${numDays} days`,
        remarks: remarks.trim()
    })

    return tx
}

/**
 * Updates a policy category in HR policies with full audit logging.
 */
export const updateHrPolicyCategory = (staffCategory, updatedCategoryData, performedBy = 'HR Administrator') => {
    const policies = getHrPolicies()
    const key = staffCategory.toLowerCase() === 'academic' ? 'academic' : 'nonAcademic'
    const policyGroup = policies[key] || DEFAULT_HR_POLICIES[key]

    const catIndex = policyGroup.categories.findIndex((c) => c.code === updatedCategoryData.code)
    let oldVal = 'None'
    if (catIndex >= 0) {
        oldVal = JSON.stringify(policyGroup.categories[catIndex])
        policyGroup.categories[catIndex] = {
            ...policyGroup.categories[catIndex],
            ...updatedCategoryData
        }
    } else {
        policyGroup.categories.push(updatedCategoryData)
    }

    policies[key] = policyGroup
    saveHrPolicies(policies)

    recordAuditLog({
        actorName: performedBy,
        module: 'Attendance & Leave',
        action: 'UPDATE_HR_LEAVE_POLICY',
        entityId: `${staffCategory}-${updatedCategoryData.code}`,
        previousState: oldVal,
        newState: JSON.stringify(updatedCategoryData),
        remarks: `Updated leave policy for ${staffCategory} - ${updatedCategoryData.name || updatedCategoryData.code}`
    })

    return policyGroup
}

/**
 * Check if the active role can administer HR policies.
 */
export const canUserManagePolicies = (role) => ['hr', 'superadmin', 'admin'].includes(roleKeyOf(role))

/**
 * Returns dynamic KPI metrics matching Section 2 specification.
 */
export const getRoleAwareKPIs = (userRole, employeeId, userEmail) => {
    const normalizedRole = (userRole || '').trim().toLowerCase()
    const roleKey = roleKeyOf(userRole)
    const isLeadership = FULL_ACCESS_MANAGEMENT_ROLES.some((r) => roleKeyOf(r) === roleKey)

    const isDeptHead = [
        'coordinator',
        'stationery-store-manager',
        'transport-manager',
        'account-head',
        'it-support-manager',
        'gatekeeper-manager',
        'housekeeping-manager',
        'maintenance-manager',
        'maintenancemanager',
        'canteen-manager'
    ].some((r) => roleKeyOf(r) === roleKey)

    if (isLeadership || isDeptHead) {
        const authorizedAttendance = getAuthorizedAttendanceRecords(userRole, userEmail, employeeId)
        const authorizedRequests = getAuthorizedReceivedLeaveRequests(userRole, userEmail)
        const staffCount = isAttendanceLeaveApiMode()
            ? new Set(authorizedAttendance.map((r) => r.employeeId)).size
            : isLeadership ? ENTERPRISE_EMPLOYEES.length : authorizedAttendance.length

        const presentToday = authorizedAttendance.filter((r) => r.status === 'Present' || r.status === 'Late Arrival').length
        const onLeaveToday = authorizedAttendance.filter((r) => r.status === 'On Leave').length
        const pendingApprovals = authorizedRequests.filter((r) => r.status === 'Pending').length

        return {
            isManagement: true,
            totalStaff: staffCount,
            presentToday,
            onLeaveToday,
            pendingLeaveApprovals: pendingApprovals
        }
    } else {
        const empId =
            employeeId ||
            ENTERPRISE_EMPLOYEES.find(
                (e) => e.email.toLowerCase() === (userEmail || '').toLowerCase() || e.roleKey === normalizedRole
            )?.id ||
            'EMP-TCH-006'
        const attendance = getAttendanceRecords().filter((r) => r.employeeId === empId)
        const presentDays = attendance.filter((r) => r.status === 'Present' || r.status === 'Late Arrival').length

        const balance = calculateEmployeeLeaveBalance(empId)
        const myRequests = getMyLeaveRequests(empId)
        const pendingLeaveRequests = myRequests.filter((r) => r.status === 'Pending').length
        const approvedLeaveDays = myRequests
            .filter((r) => r.status === 'Approved')
            .reduce((sum, r) => sum + Number(r.totalDays || 0), 0)

        return {
            isManagement: false,
            presentDays,
            leaveBalance: balance.summary.availableBalance,
            pendingLeaveRequests,
            approvedLeaveDays
        }
    }
}

