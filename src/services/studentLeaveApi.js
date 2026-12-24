import { apiRequest, getAccessToken, isApiStudentsEnabled } from './apiClient.js'

export const canUseStudentLeaveApi = () => isApiStudentsEnabled() && Boolean(getAccessToken())

export const listStudentLeaveApi = () => apiRequest('/academics/student-leave')

export const createStudentLeaveApi = (body) =>
    apiRequest('/academics/student-leave', { method: 'POST', body })

export const decideStudentLeaveApi = (leaveId, body) =>
    apiRequest(`/academics/student-leave/${encodeURIComponent(leaveId)}`, { method: 'PATCH', body })
