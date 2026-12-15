import { apiRequest, getAccessToken, getApiBaseUrl, isApiAuthEnabled } from './apiClient.js'

/** eSSL / biometric admin APIs — same JWT gate as ops/attendance. */
export const canUseEsslApi = () => isApiAuthEnabled() && Boolean(getAccessToken())

export const getEsslStatusApi = () => apiRequest('/essl/status')

export const getEsslDashboardSummaryApi = (audience = 'admin') =>
    apiRequest(`/essl/dashboard-summary?audience=${encodeURIComponent(audience || 'admin')}`)

export const getEsslMappingReportApi = () => apiRequest('/essl/mappings/report')

export const listEsslMappingsApi = () => apiRequest('/essl/mappings')

export const putEsslMappingsApi = (mappings, { validateErp = true } = {}) =>
    apiRequest(`/essl/mappings?validateErp=${validateErp ? 'true' : 'false'}`, {
        method: 'PUT',
        body: Array.isArray(mappings) ? mappings : { mappings },
    })

export const importEsslMappingsCsvApi = async (file, { validateErp = true } = {}) => {
    const token = getAccessToken()
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(
        `${getApiBaseUrl()}/essl/mappings/import-csv?validateErp=${validateErp ? 'true' : 'false'}`,
        {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            body: form,
        },
    )
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
        const message = data?.detail || data?.message || `Mapping import failed (${res.status})`
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message))
    }
    return data
}
