import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { liveArray } from '../../../Common/RBAC/liveArray'

export const ATTENDANCE_STATUSES = ['Present', 'Absent', 'Half Day', 'Late', 'On Duty']

export const statusBadgeColor = {
    Present: 'bg-[#4CAF5033] text-[#4CAF50]',
    Absent: 'bg-[#FF000033] text-[#FF0000]',
    'Half Day': 'bg-[#FF980033] text-[#FF9800]',
    Late: 'bg-[#FF980033] text-[#FF9800]',
    'On Duty': 'bg-[#2196F333] text-[#2196F3]',
}

/** Empty by default — never invent gatekeeper team punch rows offline. */
const DEMO_GATEKEEPERS_ATTENDANCE_LIST = []

const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

export const getGatekeepersAttendanceList = () =>
    (apiCatalogMode() ? [] : DEMO_GATEKEEPERS_ATTENDANCE_LIST.map((row) => ({ ...row })))

/** Offline demo only — empty when campus API auth is enabled (never invent 6 rows). */
export const GATEKEEPERS_ATTENDANCE_LIST = liveArray(getGatekeepersAttendanceList)
