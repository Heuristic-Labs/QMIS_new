import { getClasses, getSections } from '../../../../Common/RBAC/academicsCatalogData'
import { getAccessToken, isApiAuthEnabled } from '../../../../services/apiClient'
import { liveArray } from '../../../../Common/RBAC/liveArray'

const DEMO_CLASS_OPTIONS = []
const DEMO_SECTION_OPTIONS = []
const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

export const CLASS_OPTIONS = liveArray(() => {
    const fromCatalog = getClasses()
    if (fromCatalog.length) return fromCatalog
    return []
})

export const SECTION_OPTIONS = liveArray(() => {
    const fromCatalog = getSections()
    if (fromCatalog.length) return fromCatalog
    return []
})

export const statusBadgeColor = {
    Present: 'bg-[#4CAF5033] text-[#4CAF50]',
    Absent: 'bg-[#FF000033] text-[#FF0000]',
    // Statuses the attendance API can return in addition to Present / Absent.
    Late: 'bg-[#FF980033] text-[#E65100]',
    Holiday: 'bg-[#2196F333] text-[#1565C0]',
    'Not marked': 'bg-[#9E9E9E33] text-[#616161]',
}

export const STUDENT_ATTENDANCE = []

export const filterStudentAttendance = (records, { search = '', className = '', section = '' } = {}) => {
    const query = search.trim().toLowerCase()

    return records.filter((record) => {
        const matchesSearch =
            !query ||
            [record.admissionNo, record.studentName, record.className, record.section].some((field) =>
                field.toLowerCase().includes(query),
            )
        const matchesClass = !className || record.className === className
        const matchesSection = !section || record.section === section

        return matchesSearch && matchesClass && matchesSection
    })
}
