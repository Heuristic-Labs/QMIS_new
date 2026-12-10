/**
 * Recognition & Performance Management Data Engine
 * Serves Academic (Students & Class-wise recognitions) and Non-Academic (Employees & Department-wise recognitions).
 * Implements role-based visibility, bulk selection, and automated Star of the Year calculations.
 */
import { canUseOpsApi, listOpsCollectionApi, upsertOpsItemApi } from '../../services/opsApi.js'

export const ACADEMIC_YEARS = ['2025-2026', '2026-2027']
export const CURRENT_ACADEMIC_YEAR = '2025-2026'

export const RECOGNITION_MONTHS = [
    'June 2025',
    'July 2025',
    'August 2025',
    'September 2025',
    'October 2025',
    'November 2025',
    'December 2025',
    'January 2026',
    'February 2026',
    'March 2026',
]

export const CURRENT_MONTH = 'September 2025'

// ==========================================
// 1. ACADEMIC CLASSES, SECTIONS & STUDENTS
// ==========================================

export const ALL_CLASSES = [
    { className: 'Grade 5', wing: 'Primary Wing', sections: ['A', 'B'] },
    { className: 'Grade 6', wing: 'Middle Wing', sections: ['A', 'B', 'C'] },
    { className: 'Grade 7', wing: 'Middle Wing', sections: ['A', 'B', 'C'] },
    { className: 'Grade 8', wing: 'Middle Wing', sections: ['A', 'B', 'C'] },
    { className: 'Grade 9', wing: 'Secondary Wing', sections: ['A', 'B', 'C'] },
    { className: 'Grade 10', wing: 'Secondary Wing', sections: ['A', 'B', 'C'] },
    { className: 'Grade 11', wing: 'Senior Secondary Wing', sections: ['A', 'B'] },
    { className: 'Grade 12', wing: 'Senior Secondary Wing', sections: ['A', 'B'] },
]

/** Live class rosters come from enrolled students / API — never invent campus classes here. */
export const CLASS_ASSIGNMENTS = {}

// ==========================================
// 2. NON-ACADEMIC DEPARTMENTS & EMPLOYEES
// ==========================================

/** Live department staff come from HR / ops API — never invent employees here. */
export const NON_ACADEMIC_DEPARTMENTS = []

// ==========================================
// 3. SEED FINALIZED MONTHLY RECOGNITIONS
// ==========================================

const SEED_ACADEMIC_SOM = []
const SEED_NON_ACADEMIC_SOM = []

// ==========================================
// 4. STORAGE ACCESS & MUTATIONS
// ==========================================

/** In-memory copy of the server lists. Seed data is only used when the API is off (unit tests). */
const recognitionMemory = { ready: false, academic: null, nonAcademic: null }
export const RECOGNITION_SOM_EVENT = 'schoolerp-recognition-som'
const SOM_CONFIG = 'som-config'

const recognitionApiMode = () => canUseOpsApi()

const emitRecognition = () => {
    try {
        window.dispatchEvent(new CustomEvent(RECOGNITION_SOM_EVENT))
    } catch {
        /* ignore */
    }
}

const recordsOf = (rows, id) => {
    const row = (Array.isArray(rows) ? rows : []).find((item) => item && item.id === id)
    return Array.isArray(row?.records) ? row.records : []
}

/** Load academic and non-academic nominations from som-config. Does not write the demo seed into PostgreSQL. */
export async function hydrateRecognitionFromApi() {
    if (!recognitionApiMode()) {
        recognitionMemory.academic = []
        recognitionMemory.nonAcademic = []
        recognitionMemory.ready = true
        emitRecognition()
        return true
    }
    const rows = await listOpsCollectionApi(SOM_CONFIG)
    recognitionMemory.academic = recordsOf(rows, 'academic-som')
    recognitionMemory.nonAcademic = recordsOf(rows, 'nonacademic-som')
    recognitionMemory.ready = true
    emitRecognition()
    return true
}

export const getAcademicSomRecords = () => {
    if (recognitionMemory.ready) return recognitionMemory.academic || []
    return []
}

const saveRecognitionList = async (itemId, field, record) => {
    if (!recognitionMemory.ready) {
        if (recognitionApiMode()) await hydrateRecognitionFromApi()
        else {
            recognitionMemory.academic = recognitionMemory.academic || []
            recognitionMemory.nonAcademic = recognitionMemory.nonAcademic || []
            recognitionMemory.ready = true
        }
    }
    const current = recognitionMemory[field] || []
    const updated = [record, ...current.filter((row) => row.id !== record.id)]
    if (!recognitionApiMode()) {
        recognitionMemory[field] = updated
        emitRecognition()
        return { success: true, records: updated }
    }
    try {
        await upsertOpsItemApi(SOM_CONFIG, itemId, { records: updated })
        recognitionMemory[field] = updated
        emitRecognition()
        return { success: true, records: updated }
    } catch (error) {
        return { success: false, message: error?.message || 'The nomination could not be saved.' }
    }
}

export const saveAcademicSomRecord = (record) => saveRecognitionList('academic-som', 'academic', record)

export const getNonAcademicSomRecords = () => {
    if (recognitionMemory.ready) return recognitionMemory.nonAcademic
    if (!recognitionApiMode()) return []
    return []
}

export const saveNonAcademicSomRecord = (record) => saveRecognitionList('nonacademic-som', 'nonAcademic', record)

// ==========================================
// 5. STAR OF THE YEAR AUTOMATIC CALCULATIONS
// ==========================================

/**
 * Calculates Academic Star of the Year based on finalized Star of the Month records.
 * Formula:
 * - Minimum 2 monthly recognitions for eligibility.
 * - Cumulative Score = (Monthly Wins * 20 pts) + (Avg Monthly Score * 0.5) + (Attendance * 0.3)
 */
export const calculateAcademicStarOfYear = (academicYear = CURRENT_ACADEMIC_YEAR) => {
    const records = getAcademicSomRecords().filter(
        (r) => r.academicYear === academicYear && r.status === 'Published'
    )

    const studentMap = {}

    records.forEach((record) => {
        if (!studentMap[record.studentId]) {
            studentMap[record.studentId] = {
                studentId: record.studentId,
                studentName: record.studentName,
                classSection: record.classSection,
                className: record.className,
                section: record.section,
                monthlyWins: [],
                totalScorePoints: 0,
                gpaList: [],
            }
        }
        studentMap[record.studentId].monthlyWins.push(record.month)
        studentMap[record.studentId].totalScorePoints += Number(record.score || 95)
        studentMap[record.studentId].gpaList.push(Number(record.gpa || 3.8))
    })

    const aggregated = Object.values(studentMap).map((item) => {
        const somCount = item.monthlyWins.length
        const avgScore = Number((item.totalScorePoints / somCount).toFixed(1))
        const avgGpa = Number((item.gpaList.reduce((a, b) => a + b, 0) / somCount).toFixed(2))

        // Look up registered student attendance from catalog
        const classInfo = CLASS_ASSIGNMENTS[item.classSection]
        const matchedStudent = classInfo?.students?.find((s) => s.id === item.studentId)
        const attendance = matchedStudent?.attendance || 97.5

        // Transparent cumulative evaluation score (Max: 100)
        // Wins weight: 20 pts per win (capped at 40), avgScore weight: 40%, attendance: 20%
        const cumulativeScore = Math.min(
            100,
            Math.round(
                Math.min(somCount * 15, 35) +
                (avgScore * 0.45) +
                (attendance * 0.20)
            )
        )

        const isEligible = somCount >= 2 && cumulativeScore >= 85

        return {
            ...item,
            somCount,
            avgScore,
            avgGpa,
            attendance,
            cumulativeScore,
            isEligible,
            eligibilityReason: isEligible
                ? 'Met minimum threshold: ≥ 2 SOM awards and cumulative score ≥ 85%'
                : 'Pending eligibility: requires ≥ 2 SOM awards',
        }
    })

    // Sort descending by cumulative score
    aggregated.sort((a, b) => b.cumulativeScore - a.cumulativeScore || b.somCount - a.somCount)

    // Assign formal ranks
    return aggregated.map((cand, idx) => ({
        ...cand,
        rank: idx + 1,
        titleAward: idx === 0 ? 'Star of the Year Winner' : idx === 1 ? 'First Runner-Up' : idx === 2 ? 'Second Runner-Up' : 'Honorary Finalist',
    }))
}

/**
 * Calculates Non-Academic Star of the Year based on department SOM records.
 */
export const calculateNonAcademicStarOfYear = (academicYear = CURRENT_ACADEMIC_YEAR) => {
    const records = getNonAcademicSomRecords().filter(
        (r) => r.academicYear === academicYear && r.status === 'Published'
    )

    const empMap = {}

    records.forEach((record) => {
        if (!empMap[record.employeeId]) {
            empMap[record.employeeId] = {
                employeeId: record.employeeId,
                employeeName: record.employeeName,
                department: record.department,
                designation: record.designation,
                monthlyWins: [],
                totalKpiPoints: 0,
            }
        }
        empMap[record.employeeId].monthlyWins.push(record.month)
        empMap[record.employeeId].totalKpiPoints += Number(record.kpiScore || 95)
    })

    const aggregated = Object.values(empMap).map((item) => {
        const somCount = item.monthlyWins.length
        const avgKpi = Number((item.totalKpiPoints / somCount).toFixed(1))

        // Find employee attendance
        let attendance = 98.0
        for (const dept of NON_ACADEMIC_DEPARTMENTS) {
            const emp = dept.employees.find((e) => e.id === item.employeeId)
            if (emp) {
                attendance = emp.attendance
                break
            }
        }

        const cumulativeScore = Math.min(
            100,
            Math.round(
                Math.min(somCount * 15, 35) +
                (avgKpi * 0.45) +
                (attendance * 0.20)
            )
        )

        const isEligible = somCount >= 2 && cumulativeScore >= 85

        return {
            ...item,
            somCount,
            avgKpi,
            attendance,
            cumulativeScore,
            isEligible,
            eligibilityReason: isEligible
                ? 'Eligible: ≥ 2 Department recognitions and cumulative performance score ≥ 85%'
                : 'Pending: requires ≥ 2 monthly recognitions',
        }
    })

    aggregated.sort((a, b) => b.cumulativeScore - a.cumulativeScore || b.somCount - a.somCount)

    return aggregated.map((cand, idx) => ({
        ...cand,
        rank: idx + 1,
        titleAward: idx === 0 ? 'Non-Academic Star of the Year' : idx === 1 ? 'Excellence in Service Runner-Up' : 'Merit Finalist',
    }))
}

// ==========================================
// 6. ROLE-BASED ACCESS & PERMISSION RESOLVERS
// ==========================================

/**
 * Returns authorized classes based on logged-in user role and email.
 * - Class Teacher: only classes assigned on the server roster.
 * - Academic Coordinator: Secondary & Sr. Secondary wings (Grades 8-12).
 * - Principal / Director / Super Admin: All authorized classes school-wide (Grades 1-12).
 */
export const getAuthorizedClassesForUser = (userRole, userEmail) => {
    const allClassSectionKeys = Object.keys(CLASS_ASSIGNMENTS)

    if (userRole === 'teacher') {
        const normalized = (userEmail || '').trim().toLowerCase()
        return allClassSectionKeys.filter((key) => {
            const assignment = CLASS_ASSIGNMENTS[key]
            return String(assignment?.classTeacherEmail || '').toLowerCase() === normalized
        })
    }

    if (userRole === 'coordinator') {
        return allClassSectionKeys.filter((key) =>
            key.startsWith('Grade 9') || key.startsWith('Grade 10') || key.startsWith('Grade 11') || key.startsWith('Grade 12')
        )
    }

    // Principal, Director, Super Admin, Admin
    return allClassSectionKeys
}

/**
 * Returns authorized departments based on user role.
 * - Department Head: ONLY their department.
 * - Director / Principal / Super Admin / HR: All non-academic departments.
 */
export const getAuthorizedDepartmentsForUser = (userRole) => {
    const normalizedRole = (userRole || '').replace(/[-_\s]/g, '').toLowerCase()
    const roleToDeptMap = {
        stationerystoremanager: 'dept-stores',
        transportmanager: 'dept-transport',
        accounthead: 'dept-finance',
        hr: 'dept-hr',
        itsupportmanager: 'dept-it',
        gatekeepermanager: 'dept-security',
        housekeepingmanager: 'dept-housekeeping',
        canteenmanager: 'dept-dining',
    }

    const assignedDeptId = roleToDeptMap[normalizedRole]
    if (assignedDeptId) {
        return NON_ACADEMIC_DEPARTMENTS.filter((d) => d.id === assignedDeptId)
    }

    // Managing Director, Principal, Super Admin, Admin have organization-wide visibility
    return NON_ACADEMIC_DEPARTMENTS
}
