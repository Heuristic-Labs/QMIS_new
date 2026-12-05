import {
    canUseAcademicsApi,
    listAcademicsCollectionApi,
    replaceAcademicsCollectionApi,
    stripAcademicsMeta,
} from '../../../services/academicsApi'
import { canUseEmployeeDirectoryApi, loadEmployeeDirectory } from '../../../services/employeeDirectoryApi'
import { apiRequest, getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import {
    getClasses as getCatalogClasses,
    getSections as getCatalogSections,
    getSectionsForClass as getCatalogSectionsForClass,
    getSubjects as getCatalogSubjects,
} from '../../../Common/RBAC/academicsCatalogData'
import { liveArray } from '../../../Common/RBAC/liveArray'
import { CLASS_LEVEL_OPTIONS } from '../../Admin/Class/ClassDetails/classDetailsOptions'
import { ensureClassCatalogHydrated } from '../../../services/classDetailsApi'

export const STORAGE_KEY = 'principal-teacher-allocation'
export const TEACHER_ALLOCATIONS_UPDATED_EVENT = 'schoolerp-teacher-allocations-updated'

const emitUpdated = () => {
    try {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent(TEACHER_ALLOCATIONS_UPDATED_EVENT))
        }
    } catch {
        /* ignore */
    }
}

export const ROUTE_BASE = '/principal/academic/teacher-allocation'

export const ALLOCATION_STATUSES = ['Active', 'Inactive', 'Not Allocated']

export const ACADEMIC_YEARS = ['2026–2027', '2025–2026']

const FALLBACK_GRADES = [...CLASS_LEVEL_OPTIONS]

const FALLBACK_SECTIONS = ['A', 'B', 'C']

const FALLBACK_SUBJECTS = [
    'Mathematics',
    'English',
    'Science',
    'Tamil',
    'Social Science',
    'Computer Science',
]

const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

const normalizeGradeLabel = (value) => {
    const text = String(value || '').trim()
    if (!text) return ''
    if (/^grade\s+/i.test(text)) return text.replace(/^grade\s+/i, 'Grade ')
    if (/^\d+[A-Z]?$/i.test(text)) return `Grade ${text}`
    return text
}

export const getGrades = () => {
    const fromCatalog = getCatalogClasses().map(normalizeGradeLabel).filter(Boolean)
    if (fromCatalog.length) return [...new Set(fromCatalog)]
    return apiCatalogMode() ? [] : [...FALLBACK_GRADES]
}

export const getSections = () => {
    const fromCatalog = getCatalogSections().map((item) => String(item || '').trim().toUpperCase()).filter(Boolean)
    if (fromCatalog.length) return [...new Set(fromCatalog)]
    return apiCatalogMode() ? [] : [...FALLBACK_SECTIONS]
}

export const getSectionsForClass = (className) => {
    const fromCatalog = getCatalogSectionsForClass(className)
    if (fromCatalog.length) return fromCatalog
    return apiCatalogMode() ? [] : [...FALLBACK_SECTIONS]
}

export const hydrateClassCatalogForAllocation = () => ensureClassCatalogHydrated()

let masterSubjects = []
let masterAcademicYears = []

export const hydrateMasterSubjects = async () => {
    if (!isApiAuthEnabled() || !getAccessToken()) return false
    try {
        const [rows, years] = await Promise.all([
            apiRequest('/masters/subjects'),
            apiRequest('/masters/academic-years').catch(() => null),
        ])
        masterSubjects = (Array.isArray(rows) ? rows : [])
            .map((row) => String(row?.name || '').trim())
            .filter(Boolean)
        if (Array.isArray(years)) {
            masterAcademicYears = years
                .filter((row) => row && row.is_active !== false && String(row.name || '').trim())
                .sort((a, b) => Number(Boolean(b.is_current)) - Number(Boolean(a.is_current)))
                .map((row) => String(row.name).trim())
        }
        return true
    } catch {
        return false
    }
}

export const getAcademicYears = () => {
    if (masterAcademicYears.length) return [...new Set(masterAcademicYears)]
    return [...ACADEMIC_YEARS]
}

/** Synonym groups — map free-text / legacy names onto the campus master subject when possible. */
const SUBJECT_SYNONYM_GROUPS = [
    ['social', 'social science', 'social studies', 'sst', 'evs'],
    ['maths', 'math', 'mathematics'],
    ['english', 'engish'],
    ['science', 'general science'],
    ['computer science', 'computers', 'computer', 'cs', 'ict'],
    ['tamil'],
]

const subjectGroup = (value) => {
    const key = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')
    if (!key) return null
    return SUBJECT_SYNONYM_GROUPS.find((group) => group.includes(key)) || null
}

/** Prefer the campus master spelling for a subject label (e.g. Social Science → Social). */
export const resolveSubjectToMaster = (label, masters = masterSubjects) => {
    const list = (Array.isArray(masters) && masters.length ? masters : getSubjects()).map((item) =>
        String(item || '').trim(),
    ).filter(Boolean)
    const raw = String(label || '').trim()
    if (!raw) return ''
    const exact = list.find((item) => item.toLowerCase() === raw.toLowerCase())
    if (exact) return exact
    const group = subjectGroup(raw)
    if (!group) return raw
    const hit = list.find((item) => group.includes(item.toLowerCase()))
    return hit || raw
}

export const canonicalizeAllocationSubjects = (record, masters = masterSubjects) => {
    const resolve = (label) => resolveSubjectToMaster(label, masters)
    const subjects = [...new Set((record.subjects || []).map(resolve).filter(Boolean))]
    const mappings = (record.mappings || []).map((row) => ({
        ...row,
        subject: resolve(row.subject),
    }))
    return { ...record, subjects, mappings }
}

export const getSubjects = () => {
    const byKey = new Map()
    // API mode: campus masters only (never mix in demo catalog names like "Social Science").
    if (apiCatalogMode() && masterSubjects.length) {
        masterSubjects.forEach((item) => {
            const name = String(item || '').trim()
            if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name)
        })
        return [...byKey.values()].sort((a, b) => a.localeCompare(b))
    }
    const fallbackSubjects = apiCatalogMode() ? [] : FALLBACK_SUBJECTS
    ;[...masterSubjects, ...getCatalogSubjects(), ...fallbackSubjects].forEach((item) => {
        const name = String(item || '').trim()
        if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name)
    })
    return [...byKey.values()].sort((a, b) => a.localeCompare(b))
}

export const GRADES = liveArray(getGrades)
export const SECTIONS = liveArray(getSections)
export const SUBJECTS = liveArray(getSubjects)

export let DEPARTMENTS = [
    'Academic',
    'Mathematics',
    'English',
    'Science',
    'Tamil',
    'Social Science',
    'Computer Science',
]

export const allocationStatusColor = {
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    Inactive: 'bg-[#FF980033] text-[#FF9800]',
    'Not Allocated': 'bg-[#66708533] text-[#667085]',
}

let teacherRoster = null
let teacherRosterHydrating = null
let teacherRosterStatus = 'idle'

export const getTeacherRosterStatus = () => teacherRosterStatus

const dashToEmpty = (value) => {
    const text = String(value ?? '').trim()
    return !text || text === '—' ? '' : text
}

const isInactiveEmployment = (status) =>
    /^(inactive|relieved|terminated|resigned|exited|left)$/i.test(String(status || '').trim())

export const isAllocatableTeacherRecord = (row, detail = null) => {
    if (!row) return false
    if (isInactiveEmployment(row.status)) return false
    const designation = dashToEmpty(detail?.employmentInfo?.designation || row.role)
    const department = dashToEmpty(row.department)
    const category = dashToEmpty(detail?.employmentInfo?.category)
    const role = dashToEmpty(row.role)
    const blob = `${role} ${designation} ${department} ${category}`.toLowerCase()
    if (/\b(principal|director|jointdirector\w*|administrator|admin|accountant|accounts|hr\b|gate|security|driver|peon|clerk|nurse)\b/.test(blob)) {
        if (!/\bteacher\b|\btgt\b|\bpgt\b|\bprt\b|\bleturer\b/.test(blob)) return false
    }
    if (/\bteacher\b|\btgt\b|\bpgt\b|\bprt\b|\bleturer\b|\binstructor\b/.test(blob)) return true
    if (/\bacademic/.test(blob)) return true
    if (String(role).toLowerCase() === 'teacher') return true
    return false
}

export const mapDirectoryRecordToTeacher = ({ row, detail }) => {
    const employeeId = String(row.employeeId || row.id || '').trim()
    const designation =
        dashToEmpty(detail?.employmentInfo?.designation) ||
        dashToEmpty(row.role) ||
        'Teacher'
    return {
        employeeId,
        name: dashToEmpty(row.name) || employeeId,
        email: dashToEmpty(row.email || detail?.contactInfo?.email || detail?.email).toLowerCase(),
        department: dashToEmpty(row.department) || 'Academic',
        designation,
        qualification:
            dashToEmpty(row.qualification) ||
            dashToEmpty(detail?.professionalInfo?.qualification) ||
            '',
        joiningDate: dashToEmpty(detail?.professionalInfo?.joiningDate) || '',
        profilePhoto: row.profileImage || '',
        source: row.source || 'hr',
    }
}

const rebuildDepartments = (teachers) => {
    const unique = [...new Set(teachers.map((item) => item.department).filter(Boolean))]
    DEPARTMENTS = unique.length ? unique.sort((a, b) => a.localeCompare(b)) : DEPARTMENTS
}

export const getDepartments = () => [...DEPARTMENTS]

export const getTeachers = () => {
    if (Array.isArray(teacherRoster) && teacherRoster.length) return [...teacherRoster]
    return []
}

export const TEACHERS = liveArray(getTeachers)

/** Teacher display names from the HR directory, for dropdowns that store a name. */
export const getTeacherNames = () => [...new Set(getTeachers().map((item) => item.name).filter(Boolean))]

let coordinatorRoster = []

/** Active coordinators from the HR directory (filled when the directory is hydrated). */
export const getCoordinators = () => [...coordinatorRoster]

export const setTeacherRoster = (teachers) => {
    teacherRoster = Array.isArray(teachers) ? teachers : []
    rebuildDepartments(teacherRoster)
    emitUpdated()
}

export const clearTeacherRosterMemory = () => {
    teacherRoster = null
    coordinatorRoster = []
    emitUpdated()
}

export const hydrateTeachersFromDirectory = async ({ force = false } = {}) => {
    if (!force && Array.isArray(teacherRoster) && teacherRoster.length) return true
    if (teacherRosterHydrating) return teacherRosterHydrating

    teacherRosterHydrating = (async () => {
        if (!canUseEmployeeDirectoryApi()) {
            teacherRoster = apiCatalogMode() ? [] : null
            teacherRosterStatus = 'idle'
            emitUpdated()
            return false
        }
        teacherRosterStatus = 'loading'
        try {
            const [{ records }] = await Promise.all([loadEmployeeDirectory(), hydrateMasterSubjects()])
            coordinatorRoster = records
                .filter(({ row, detail }) => {
                    if (!row || isInactiveEmployment(row.status)) return false
                    const blob = `${row.role || ''} ${detail?.employmentInfo?.designation || ''}`
                    return /\bcoordinator\b/i.test(blob)
                })
                .map(mapDirectoryRecordToTeacher)
                .filter((item) => item.employeeId)
            const allocatedIds = new Set(getAllocations().map((item) => String(item.employeeId)))
            const teachers = records
                .filter(({ row, detail }) => {
                    const id = String(row?.employeeId || row?.id || '')
                    return isAllocatableTeacherRecord(row, detail) || allocatedIds.has(id)
                })
                .map(mapDirectoryRecordToTeacher)
                .filter((item) => item.employeeId)

            if (teachers.length) {
                teacherRosterStatus = 'ready'
                setTeacherRoster(teachers)
                return true
            }
            teacherRoster = []
            teacherRosterStatus = 'empty'
            emitUpdated()
            return false
        } catch {
            teacherRoster = []
            teacherRosterStatus = 'error'
            emitUpdated()
            return false
        } finally {
            teacherRosterHydrating = null
        }
    })()

    return teacherRosterHydrating
}

const emptyAllocation = () => ({
    status: 'Not Allocated',
    classTeacher: null,
    teachingClasses: [],
    subjects: [],
    mappings: [],
})

let apiMemoryAllocations = null
let allocationHydrateStatus = 'idle'
let allocationHydrateError = ''
let allocationSaveInFlight = false
let lastConfirmedServerAllocations = null

const usesApiMemory = () => canUseAcademicsApi()

const purgeBrowserCopies = () => {
    try {
        localStorage?.removeItem(STORAGE_KEY)
        sessionStorage?.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

const cleanList = (rows) => (Array.isArray(rows) ? rows.map(stripAcademicsMeta) : [])

export const getAllocationHydrateStatus = () => allocationHydrateStatus
export const getAllocationHydrateError = () => allocationHydrateError
export const isAllocationSaveInFlight = () => allocationSaveInFlight
export const canSaveTeacherAllocations = () => {
    if (!usesApiMemory()) return true
    return allocationHydrateStatus === 'ready' && Array.isArray(apiMemoryAllocations) && !allocationSaveInFlight
}

export const clearTeacherAllocationMemory = () => {
    apiMemoryAllocations = null
    lastConfirmedServerAllocations = null
    allocationHydrateStatus = 'idle'
    allocationHydrateError = ''
    emitUpdated()
}

export const hydrateTeacherAllocationsFromApi = async ({ force = false } = {}) => {
    if (!canUseAcademicsApi()) {
        allocationHydrateStatus = 'idle'
        allocationHydrateError = ''
        return false
    }
    if (!force && allocationHydrateStatus === 'ready' && Array.isArray(apiMemoryAllocations)) {
        return true
    }
    allocationHydrateStatus = 'loading'
    allocationHydrateError = ''
    emitUpdated()
    try {
        const rows = await listAcademicsCollectionApi('teacher-allocations')
        const cleaned = cleanList(Array.isArray(rows) ? rows : [])
        apiMemoryAllocations = cleaned
        lastConfirmedServerAllocations = cleaned.map((row) => ({ ...row }))
        allocationHydrateStatus = 'ready'
        allocationHydrateError = ''
        purgeBrowserCopies()
        emitUpdated()
        return true
    } catch (error) {
        // CA-05: do not treat a failed load as an empty collection (would wipe on save).
        apiMemoryAllocations = null
        allocationHydrateStatus = 'error'
        allocationHydrateError = error?.message || 'Could not load teacher allocations from the server.'
        emitUpdated()
        return false
    }
}

export const getAllocations = () => {
    if (usesApiMemory() || apiCatalogMode()) {
        if (!Array.isArray(apiMemoryAllocations)) return []
        return [...apiMemoryAllocations]
    }
    try {
        if (typeof localStorage !== 'undefined') {
            const stored = localStorage.getItem(STORAGE_KEY)
            if (stored) return JSON.parse(stored)
        }
    } catch {
        /* ignore */
    }
    return []
}

export const isUsingDemoAllocations = () => false

export const saveAllocations = async (records) => {
    const list = Array.isArray(records) ? records : []
    if (usesApiMemory()) {
        if (!canSaveTeacherAllocations()) {
            return {
                success: false,
                errors: [
                    allocationHydrateStatus === 'error'
                        ? (allocationHydrateError || 'Allocations have not loaded. Retry before saving.')
                        : 'Wait for teacher allocations to finish loading before saving.',
                ],
            }
        }
        const previous = Array.isArray(lastConfirmedServerAllocations)
            ? lastConfirmedServerAllocations.map((row) => ({ ...row }))
            : []
        allocationSaveInFlight = true
        apiMemoryAllocations = list
        emitUpdated()
        try {
            const saved = await replaceAcademicsCollectionApi('teacher-allocations', cleanList(list))
            const cleaned = cleanList(Array.isArray(saved) ? saved : list)
            apiMemoryAllocations = cleaned
            lastConfirmedServerAllocations = cleaned.map((row) => ({ ...row }))
            allocationSaveInFlight = false
            emitUpdated()
            return { success: true, records: cleaned }
        } catch (error) {
            apiMemoryAllocations = previous
            lastConfirmedServerAllocations = previous.map((row) => ({ ...row }))
            allocationSaveInFlight = false
            emitUpdated()
            return {
                success: false,
                errors: [error?.message || 'Could not save teacher allocations. Changes were not kept.'],
            }
        }
    }
    if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
    }
    emitUpdated()
    return { success: true, records: list }
}

export const getTeacherById = (employeeId) => {
    const key = String(employeeId || '')
    return getTeachers().find((item) => String(item.employeeId) === key) ?? null
}

export const getAllocationByEmployeeId = (employeeId) =>
    getAllocations().find((item) => String(item.employeeId) === String(employeeId)) ?? null

export const getTeacherAllocationRow = (teacher) => {
    const allocation = getAllocationByEmployeeId(teacher.employeeId) ?? emptyAllocation()
    const classTeacherLabel = allocation.classTeacher
        ? `${allocation.classTeacher.className} - ${allocation.classTeacher.section}`
        : '—'

    return {
        ...teacher,
        allocation,
        classTeacherLabel,
        teachingClassesLabel: allocation.teachingClasses.length
            ? allocation.teachingClasses.join(', ')
            : '—',
        subjectsLabel: allocation.subjects.length ? allocation.subjects.join(', ') : '—',
        status: allocation.status,
    }
}

export const getTeacherAllocationRows = () =>
    getTeachers().map((teacher) => getTeacherAllocationRow(teacher))

export const isUsingDemoTeacherRoster = () => false

export const emptyTeacherAllocationFilters = {
    search: '',
    department: '',
    className: '',
    subject: '',
    status: '',
}

export const filterTeacherAllocationRows = (rows, filters) => {
    const search = filters.search.trim().toLowerCase()

    return rows.filter((row) => {
        if (filters.department && row.department !== filters.department) return false
        if (filters.status && row.status !== filters.status) return false

        if (filters.className) {
            const inTeaching = row.allocation.teachingClasses.includes(filters.className)
            const inClassTeacher = row.allocation.classTeacher?.className === filters.className
            const inMappings = row.allocation.mappings.some((m) => m.className === filters.className)
            if (!inTeaching && !inClassTeacher && !inMappings) return false
        }

        if (filters.subject) {
            const inSubjects = row.allocation.subjects.includes(filters.subject)
            const inMappings = row.allocation.mappings.some((m) => m.subject === filters.subject)
            if (!inSubjects && !inMappings) return false
        }

        if (search) {
            const haystack = `${row.employeeId} ${row.name} ${row.department} ${row.designation} ${row.classTeacherLabel} ${row.teachingClassesLabel} ${row.subjectsLabel}`.toLowerCase()
            if (!haystack.includes(search)) return false
        }

        return true
    })
}

const mappingKey = (className, section, subject) =>
    `${String(className || '').trim().toLowerCase()}|${String(section || '').trim().toUpperCase()}|${String(subject || '').trim().toLowerCase()}`

const normYear = (value) => String(value || '').trim().replace(/\s*[-–—/]\s*/g, '-')
const normText = (value) => String(value || '').trim().toLowerCase()

export const validateAllocation = (payload, employeeId) => {
    const errors = []
    const targetId = String(employeeId || '')
    const allAllocations = getAllocations().filter((item) => String(item.employeeId) !== targetId)

    if (!payload.teachingClasses?.length) {
        errors.push('At least one teaching class must be assigned.')
    }

    if (!payload.subjects?.length) {
        errors.push('At least one subject must be assigned.')
    }

    const teachingSet = new Set(payload.teachingClasses ?? [])
    if (teachingSet.size !== (payload.teachingClasses?.length ?? 0)) {
        errors.push('Duplicate teaching classes are not allowed.')
    }

    const subjectSet = new Set(payload.subjects ?? [])
    if (subjectSet.size !== (payload.subjects?.length ?? 0)) {
        errors.push('Duplicate subjects are not allowed.')
    }

    const hasCtClass = Boolean(String(payload.classTeacher?.className || '').trim())
    const hasCtSection = Boolean(String(payload.classTeacher?.section || '').trim())
    if (hasCtClass !== hasCtSection) {
        errors.push('Select both Class and Section for Class Teacher assignment, or leave both blank.')
    }

    if (hasCtClass && hasCtSection) {
        const { academicYear, className, section } = payload.classTeacher
        const ctYear = normYear(academicYear)
        const conflict = allAllocations.find(
            (item) =>
                item.status === 'Active'
                && item.classTeacher
                && (!ctYear || !normYear(item.classTeacher.academicYear) || normYear(item.classTeacher.academicYear) === ctYear)
                && normText(item.classTeacher.className) === normText(className)
                && normText(item.classTeacher.section) === normText(section),
        )
        if (conflict) {
            errors.push(`Class Teacher for ${className} Section ${section} is already assigned to another teacher.`)
        }
    }

    const ownMappingKeys = new Set()
    const partialRow = (payload.mappings ?? []).find((row) => {
        const filled = [row.className, row.section, row.subject].filter((v) => Boolean(String(v || '').trim())).length
        return filled > 0 && filled < 3
    })
    if (partialRow) {
        errors.push('Complete Class, Section, and Subject for every mapping row, or remove incomplete rows.')
    }

    ;(payload.mappings ?? []).forEach((row) => {
        if (!row.className || !row.section || !row.subject) return
        const key = mappingKey(row.className, row.section, row.subject)
        if (ownMappingKeys.has(key)) {
            errors.push(`Duplicate mapping: ${row.className} Section ${row.section} — ${row.subject}.`)
        }
        ownMappingKeys.add(key)

        const conflict = allAllocations.find(
            (item) =>
                item.status === 'Active'
                && (item.mappings ?? []).some(
                    (m) =>
                        normText(m.className) === normText(row.className)
                        && normText(m.section) === normText(row.section)
                        && normText(m.subject) === normText(row.subject),
                ),
        )
        if (conflict) {
            errors.push(`${row.className} Section ${row.section} — ${row.subject} is already assigned to another teacher.`)
        }
    })

    return { valid: errors.length === 0, errors }
}

export const saveTeacherAllocation = async (employeeId, payload) => {
    const key = String(employeeId || '')
    // Masters must be loaded so we can rewrite legacy labels (Social Science → Social) before PUT.
    if (apiCatalogMode() && !masterSubjects.length) {
        await hydrateMasterSubjects()
    }
    const masters = getSubjects()
    const normalizedPayload = canonicalizeAllocationSubjects(
        {
            ...payload,
            subjects: payload.subjects ?? [],
            mappings: payload.mappings ?? [],
        },
        masters,
    )
    const validation = validateAllocation(normalizedPayload, key)
    if (!validation.valid) return { success: false, errors: validation.errors }

    // After synonym resolve, anything still not on the master list should be blocked client-side.
    const stillUnknown = [
        ...normalizedPayload.subjects,
        ...normalizedPayload.mappings.map((row) => row.subject).filter(Boolean),
    ].filter((label) => {
        if (!masters.length) return false
        return !masters.some((master) => master.toLowerCase() === String(label).trim().toLowerCase())
    })
    if (stillUnknown.length) {
        return {
            success: false,
            errors: [
                `Unknown subject '${stillUnknown[0]}'. Use a subject from the campus list: ${masters.join(', ')}.`,
            ],
        }
    }

    const teacher = getTeacherById(key)
    const allocations = getAllocations()
    const existingIndex = allocations.findIndex((item) => String(item.employeeId) === key)
    const existingRecord = existingIndex >= 0 ? allocations[existingIndex] : null
    const hasClassTeacher = Boolean(
        String(normalizedPayload.classTeacher?.className || '').trim()
        && String(normalizedPayload.classTeacher?.section || '').trim(),
    )
    const record = canonicalizeAllocationSubjects(
        {
            employeeId: key,
            email: teacher?.email || existingRecord?.email || '',
            status: normalizedPayload.status || 'Active',
            classTeacher: hasClassTeacher ? normalizedPayload.classTeacher : null,
            teachingClasses: normalizedPayload.teachingClasses ?? [],
            subjects: normalizedPayload.subjects ?? [],
            mappings: (normalizedPayload.mappings ?? []).filter(
                (row) => row.className && row.section && row.subject,
            ),
        },
        masters,
    )

    // Rewrite every row in the collection so a legacy "Social Science" on another teacher
    // does not 422 the whole PUT when saving this teacher.
    const updated = allocations.map((item) => canonicalizeAllocationSubjects(item, masters))
    const nextIndex = updated.findIndex((item) => String(item.employeeId) === key)
    if (nextIndex >= 0) updated[nextIndex] = record
    else updated.push(record)

    const saved = await saveAllocations(updated)
    if (!saved.success) return { success: false, errors: saved.errors || ['Save failed.'] }
    return { success: true, record }
}

export const removeTeacherAllocation = async (employeeId) => {
    const key = String(employeeId || '')
    const allocations = getAllocations()
    const updated = allocations.map((item) =>
        String(item.employeeId) === key ? { ...emptyAllocation(), employeeId: key, email: item.email || '' } : item,
    )
    const saved = await saveAllocations(updated)
    if (!saved.success) return { success: false, errors: saved.errors || ['Remove failed.'], records: getAllocations() }
    return { success: true, records: saved.records || updated }
}

export const createEmptyMappingRow = () => ({
    id: `MAP-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    className: '',
    section: '',
    subject: '',
})

export const defaultAllocationForm = () => ({
    status: 'Active',
    classTeacher: { academicYear: getAcademicYears()[0] || ACADEMIC_YEARS[0], className: '', section: '' },
    teachingClasses: [],
    subjects: [],
    mappings: [createEmptyMappingRow()],
})
