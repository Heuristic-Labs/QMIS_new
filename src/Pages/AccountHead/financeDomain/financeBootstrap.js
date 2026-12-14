/**
 * Apply Account Head–defined fee structures onto finance students as unpaid installments.
 * Never invents sample structures/categories — those come only from Define / Configure / CSV.
 */
import { DEFAULT_ACADEMIC_YEAR, FEE_INSTALLMENT_STATUSES } from './financeConstants'
import { normalizeAcademicYear, sameAcademicYear } from './financeHelpers'
import {
    buildPaymentSchedule,
    scheduleToInstallments,
} from '../FeesManagement/feePaymentSchedule'
import { isAllClassesFee, isRouteBilledFee } from '../FeesManagement/feeCampusOptions'

const classKey = (value) => String(value || '').trim().toLowerCase()

const classMatchesStructure = (studentClassName, structureClassName) => {
    if (isAllClassesFee(structureClassName)) return true
    return classKey(studentClassName) === classKey(structureClassName)
}

const isProtectedInstallment = (row) => {
    const paid = Number(row?.paidAmount) || 0
    return paid > 0 || ['PAID', 'PARTIALLY_PAID', 'WAIVED'].includes(row?.status)
}

/**
 * Build installment rows for students from existing fee structures (and their schedules).
 *
 * @param {{
 *  students?: object[],
 *  feeStructures?: object[],
 *  existingInstallments?: object[],
 *  startDateByYear?: Record<string, string>,
 * }} args
 */
const headKey = (row) => {
    const category = String(row?.feeCategoryId || '').trim().toUpperCase()
    if (category) return category
    return String(row?.feeHead || row?.name || '').trim().toLowerCase()
}

const installmentLogicalKey = (row) => {
    const part = row?.scheduleIndex ?? row?.month ?? row?.dueDate ?? ''
    return `${row?.studentId}|${headKey(row)}|${normalizeAcademicYear(row?.academicYear) || ''}|${part}`
}

const pickStructuresForStudent = (student, activeStructures) => {
    const chosen = new Map()
    activeStructures.forEach((structure) => {
        if (!classMatchesStructure(student.className, structure.className)) return
        const targetYear = String(structure.academicYear || '').trim()
        const studentYear = String(student.academicYear || '').trim()
        if (targetYear && studentYear && !sameAcademicYear(targetYear, studentYear)) return
        const key = headKey(structure)
        if (!key) return
        const specificity = isAllClassesFee(structure.className) ? 0 : 1
        const amount = Number(structure.amount) || 0
        const prev = chosen.get(key)
        if (!prev || specificity > prev.specificity || (specificity === prev.specificity && amount > prev.amount)) {
            chosen.set(key, { specificity, amount, structure })
        }
    })
    return [...chosen.values()].map((item) => item.structure)
}

const dedupeUnpaidInstallments = (installments = []) => {
    const protectedRows = []
    const unpaidByKey = new Map()
    installments.forEach((row) => {
        if (!row) return
        if (isProtectedInstallment(row)) {
            protectedRows.push(row)
            return
        }
        const key = installmentLogicalKey(row)
        const existing = unpaidByKey.get(key)
        if (!existing || (Number(row.netAmount || row.feeAmount) || 0) > (Number(existing.netAmount || existing.feeAmount) || 0)) {
            unpaidByKey.set(key, row)
        }
    })
    const protectedKeys = new Set(protectedRows.map(installmentLogicalKey))
    const unpaid = [...unpaidByKey.entries()]
        .filter(([key]) => !protectedKeys.has(key))
        .map(([, row]) => row)
    return [...unpaid, ...protectedRows]
}

export const applyFeeStructuresToStudents = ({
    students = [],
    feeStructures = [],
    existingInstallments = [],
    startDateByYear = {},
} = {}) => {
    const activeStructures = (feeStructures || []).filter(
        (row) => row && row.status !== 'INACTIVE' && row.className && Number(row.amount) > 0
            && !isRouteBilledFee(row),
    )

    const generated = []
    const structureIdsTouched = new Set()
    const logicalKeysGenerated = new Set()

    students.forEach((student) => {
        if (!classKey(student.className)) return
        pickStructuresForStudent(student, activeStructures).forEach((structure) => {
            structureIdsTouched.add(structure.id)
            const yearLabel = normalizeAcademicYear(
                student.academicYear || structure.academicYear || DEFAULT_ACADEMIC_YEAR,
            ) || DEFAULT_ACADEMIC_YEAR
            const schedule = structure.paymentSchedule || buildPaymentSchedule({
                amount: structure.amount,
                frequency: structure.frequency || 'ONE_TIME',
                academicYear: yearLabel,
                startDate: startDateByYear[structure.academicYear]
                    || startDateByYear[yearLabel]
                    || '',
                dueDayOfMonth: structure.dueDayOfMonth || 10,
            })

            const rows = scheduleToInstallments({
                schedule,
                studentId: student.id,
                academicYear: yearLabel,
                structureId: structure.id,
                feeCategoryId: structure.feeCategoryId,
                feeHead: structure.feeHead,
            })
            rows.forEach((row) => logicalKeysGenerated.add(installmentLogicalKey(row)))
            generated.push(...rows)
        })
    })

    const keep = (existingInstallments || []).filter((row) => {
        if (isProtectedInstallment(row)) return true
        if (logicalKeysGenerated.has(installmentLogicalKey(row))) return false
        if (structureIdsTouched.has(row.feeStructureId)) return false
        return true
    })

    const protectedLogical = new Set(
        keep.filter(isProtectedInstallment).map(installmentLogicalKey),
    )
    const fresh = generated.filter((row) => !protectedLogical.has(installmentLogicalKey(row)))
    const installments = dedupeUnpaidInstallments([...fresh, ...keep])

    return {
        installments,
        generatedCount: fresh.length,
        structuresApplied: structureIdsTouched.size,
        studentsMatched: new Set(fresh.map((row) => row.studentId)).size,
        meta: {
            appliedFeeStructuresAt: new Date().toISOString(),
            appliedFeeStructures: structureIdsTouched.size,
            appliedInstallments: fresh.length,
        },
    }
}

/**
 * @deprecated Use applyFeeStructuresToStudents — kept so older imports do not invent demo masters.
 */
export const buildCampusFeeLedger = (args = {}) => {
    const applied = applyFeeStructuresToStudents({
        students: args.students,
        feeStructures: args.feeStructures || [],
        existingInstallments: args.existingInstallments || [],
    })
    return {
        feeCategories: args.feeCategories || [],
        feeStructures: args.feeStructures || [],
        fineRules: args.fineRules || [],
        bankAccounts: args.bankAccounts || [],
        posTerminals: args.posTerminals || [],
        installments: applied.installments,
        approvals: [],
        meta: { ...applied.meta, demoFeeLedger: false },
    }
}

export const FEE_INSTALLMENT_UNPAID = FEE_INSTALLMENT_STATUSES.UNPAID
