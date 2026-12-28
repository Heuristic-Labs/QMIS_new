/**
 * School class order and the names front office staff look for.
 * Stored class names stay as Class Details has them (Playhome, PKG, KG 1, KG 2, Grade 1).
 */

const ROMAN = {
    i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6,
    vii: 7, viii: 8, ix: 9, x: 10, xi: 11, xii: 12,
}

const bareName = (value) => String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^(grade|class)\s+/, '')
    .replace(/[.\s-]+/g, ' ')
    .trim()

/** Pre-primary step, or null for a numbered grade. KG 1 is LKG, not Grade 1. */
export const prePrimaryStep = (className) => {
    const text = bareName(className)
    if (!text) return null
    if (/^(play\s*home|playhome|play\s*group|playgroup)\b/.test(text)) return 'playhome'
    if (/^(pkg|pre\s*kg|prekg|nursery|pre)\b/.test(text)) return 'pkg'
    if (/^(l\s*k\s*g|lkg|kg\s*1|kg1)\b/.test(text)) return 'lkg'
    if (/^(u\s*k\s*g|ukg|kg\s*2|kg2)\b/.test(text)) return 'ukg'
    if (/^(kg|kindergarten)\b/.test(text)) return 'kg'
    return null
}

const PRE_PRIMARY_RANK = { playhome: 0, pkg: 1, lkg: 2, ukg: 3, kg: 4 }

const gradeNumber = (className) => {
    if (prePrimaryStep(className)) return null
    const text = bareName(className)
    const digits = text.match(/^(\d{1,2})\b/)
    if (digits) {
        const grade = Number(digits[1])
        return grade >= 1 && grade <= 12 ? grade : null
    }
    return ROMAN[text] ?? null
}

export const compareSchoolClasses = (left, right) => {
    const a = String(left || '')
    const b = String(right || '')
    const stepA = prePrimaryStep(a)
    const stepB = prePrimaryStep(b)
    const gradeA = gradeNumber(a)
    const gradeB = gradeNumber(b)
    const group = (step, grade) => (step ? 0 : grade != null ? 1 : 2)
    const groupA = group(stepA, gradeA)
    const groupB = group(stepB, gradeB)
    if (groupA !== groupB) return groupA - groupB
    if (groupA === 0 && PRE_PRIMARY_RANK[stepA] !== PRE_PRIMARY_RANK[stepB]) {
        return PRE_PRIMARY_RANK[stepA] - PRE_PRIMARY_RANK[stepB]
    }
    if (groupA === 1 && gradeA !== gradeB) return gradeA - gradeB
    return a.localeCompare(b, undefined, { numeric: true })
}

export const sortSchoolClasses = (names) => [...(names || [])].sort(compareSchoolClasses)

/** Dropdown text. The option value stays the school's stored class name. */
export const schoolClassOptionLabel = (className) => {
    const name = String(className || '').trim()
    const step = prePrimaryStep(name)
    if (step === 'playhome') return `${name} (Pre)`
    if (step === 'pkg' && !/pre/i.test(name)) return `${name} (Pre-KG)`
    if (step === 'lkg' && !/l\.?\s*k\.?\s*g/i.test(name)) return `${name} (LKG)`
    if (step === 'ukg' && !/u\.?\s*k\.?\s*g/i.test(name)) return `${name} (UKG)`
    return name
}
