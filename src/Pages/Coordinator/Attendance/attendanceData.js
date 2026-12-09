import { getClasses, getSections } from '../../../Common/RBAC/academicsCatalogData'
import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { liveArray } from '../../../Common/RBAC/liveArray'

export const ATTENDANCE_STATUSES = ['Present', 'Absent']

export const statusBadgeColor = {
    Present: 'bg-[#4CAF5033] text-[#4CAF50]',
    Absent: 'bg-[#FF000033] text-[#FF0000]',
}

export const inOutStatusBadgeColor = {
    'On Time': 'bg-[#4CAF5033] text-[#4CAF50]',
    Late: 'bg-[#FF980033] text-[#FF9800]',
}

const DEMO_CLASSES = []
const DEMO_SECTIONS = []
const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

export const getClassOptions = () => {
    const fromCatalog = getClasses()
    if (fromCatalog.length) return fromCatalog
    return []
}

export const getSectionOptions = () => {
    const fromCatalog = getSections()
    if (fromCatalog.length) return fromCatalog
    return []
}

export const CLASSES = liveArray(getClassOptions)
export const SECTIONS = liveArray(getSectionOptions)

export const ATTENDANCE_LIST = []
