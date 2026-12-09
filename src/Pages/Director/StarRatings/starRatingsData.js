import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { getCoordinators, getTeachers } from '../../Principal/TeacherAllocation/teacherAllocationData'

export const MAX_STARS = 3

export const RATING_CATEGORY = 'Overall Performance'

export const SOY_MONTH_COUNT = 10

export const EMPLOYEE_TYPE_OPTIONS = [
    { value: 'teacher', label: 'Teacher' },
    { value: 'coordinator', label: 'Co-ordinator' },
]

export const ACADEMIC_YEARS = ['2025-2026']

export const ACADEMIC_YEAR_MONTHS = [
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

export const TEACHER_OPTIONS = [
    { id: 'TEA-1001', name: 'Mr. Ravi Kumar', department: 'Mathematics' },
    { id: 'TEA-1002', name: 'Ms. Anitha Verma', department: 'English' },
    { id: 'TEA-1003', name: 'Rajesh Kumar', department: 'Science' },
]

export const COORDINATOR_OPTIONS = [
    { id: 'COO-1001', name: 'Sandy Selva', department: 'Science' },
    { id: 'COO-1002', name: 'John Milton', department: 'Mathematics' },
    { id: 'COO-1003', name: 'Priya Nair', department: 'English' },
]

const buildSomRating = ({
    ratingId,
    month,
    academicYear,
    employeeType,
    employeeId,
    employeeName,
    department,
    rating,
    description,
}) => ({
    ratingId,
    month,
    academicYear,
    employeeType,
    employeeId,
    employeeName,
    department,
    rating,
    description,
})

/** Empty until staff star ratings are loaded from the campus API / store. */
export const MOCK_SOM_RATINGS = []

export const getEmployeeTypeLabel = (type) =>
    EMPLOYEE_TYPE_OPTIONS.find((opt) => opt.value === type)?.label ?? type

export const getAvailableSomMonths = () => {
    const months = [...new Set(MOCK_SOM_RATINGS.map((item) => item.month))]
    const order = ACADEMIC_YEAR_MONTHS
    return months.sort((a, b) => order.indexOf(a) - order.indexOf(b))
}

export const getSomRatingsByMonth = (month) =>
    MOCK_SOM_RATINGS.filter((item) => item.month === month)

export const getStarOfMonth = (month) => {
    const monthRatings = getSomRatingsByMonth(month)
    if (!monthRatings.length) return null
    return monthRatings.reduce((best, current) =>
        current.rating > best.rating ? current : best,
    )
}

export const getConsolidatedSoyRatings = (academicYear = '2025-2026') => {
    const yearRatings = MOCK_SOM_RATINGS.filter((item) => item.academicYear === academicYear)
    const grouped = yearRatings.reduce((acc, item) => {
        if (!acc[item.employeeId]) {
            acc[item.employeeId] = {
                employeeId: item.employeeId,
                employeeName: item.employeeName,
                employeeType: item.employeeType,
                department: item.department,
                academicYear,
                monthlyRatings: [],
            }
        }
        acc[item.employeeId].monthlyRatings.push({ month: item.month, rating: item.rating })
        return acc
    }, {})

    return Object.values(grouped)
        .map((entry) => {
            const total = entry.monthlyRatings.reduce((sum, item) => sum + item.rating, 0)
            const monthsRated = entry.monthlyRatings.length
            const averageRating = monthsRated ? total / monthsRated : 0
            return {
                ...entry,
                monthsRated,
                averageRating: Number(averageRating.toFixed(2)),
                annualRating: Math.round(averageRating),
            }
        })
        .sort((a, b) => b.averageRating - a.averageRating)
}

export const getStarOfYear = (academicYear = '2025-2026') => {
    const consolidated = getConsolidatedSoyRatings(academicYear)
    return consolidated[0] ?? null
}

/**
 * Teachers and co-ordinators to rate. With a server session they come from the HR directory; the fixed
 * demo names are only for the browser-only demo.
 */
export const getEmployeesByType = (employeeType) => {
    const roster = employeeType === 'coordinator' ? getCoordinators() : getTeachers()
    if (roster.length) {
        return roster.map((item) => ({ id: item.employeeId, name: item.name, department: item.department }))
    }
    if (isApiAuthEnabled() && getAccessToken()) return []
    return employeeType === 'coordinator' ? COORDINATOR_OPTIONS : TEACHER_OPTIONS
}
