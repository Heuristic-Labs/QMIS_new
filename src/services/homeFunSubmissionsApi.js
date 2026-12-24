import { apiRequest, getAccessToken, isApiStudentsEnabled } from './apiClient.js'

export const canUseHomeFunSubmissionsApi = () => isApiStudentsEnabled() && Boolean(getAccessToken())

export const listHomeFunSubmissionsApi = (assignmentId) => {
    const query = assignmentId ? `?assignmentId=${encodeURIComponent(assignmentId)}` : ''
    return apiRequest(`/academics/home-fun-submissions${query}`)
}

export const submitHomeFunApi = (body) =>
    apiRequest('/academics/home-fun-submissions', { method: 'POST', body })

export const reviewHomeFunSubmissionApi = (submissionId, body) =>
    apiRequest(`/academics/home-fun-submissions/${encodeURIComponent(submissionId)}`, {
        method: 'PATCH',
        body,
    })
