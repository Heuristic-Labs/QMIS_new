import { getClasses, getSections } from '../../../Common/RBAC/academicsCatalogData'
import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { liveArray } from '../../../Common/RBAC/liveArray'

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

export const ATTENDANCE_HISTORY = []
