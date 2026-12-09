import { useEffect, useState } from 'react'
import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { canUseOpsApi, listOpsCollectionApi } from '../../../services/opsApi'
import { getFindings, hydrateFindingsFromApi } from '../../JointDirectorAudit/FindingsCompliance/findingsComplianceData'
import { buildLiveAuditReports } from './liveAuditReports'

const mergeFindings = (primary = [], secondary = []) => {
    const map = new Map()
    secondary.forEach((row) => {
        if (row && (row.id || row.findingId)) map.set(String(row.id || row.findingId), row)
    })
    primary.forEach((row) => {
        if (row && (row.id || row.findingId)) map.set(String(row.id || row.findingId), row)
    })
    return [...map.values()]
}

export const useLiveAuditReports = () => {
    const apiMode = (isApiAuthEnabled() && Boolean(getAccessToken())) || canUseOpsApi()
    const [reloadKey, setReloadKey] = useState(0)
    const [state, setState] = useState({ key: -1, status: 'idle', live: null, error: '' })

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        Promise.allSettled([
            hydrateFindingsFromApi().then(() => getFindings()),
            canUseOpsApi() ? listOpsCollectionApi('audit-findings') : Promise.resolve([]),
        ])
            .then(([jdRes, opsRes]) => {
                if (cancelled) return
                const jdRows = jdRes.status === 'fulfilled' && Array.isArray(jdRes.value) ? jdRes.value : []
                const opsRows = opsRes.status === 'fulfilled' && Array.isArray(opsRes.value) ? opsRes.value : []
                if (jdRes.status === 'rejected' && opsRes.status === 'rejected') {
                    setState({
                        key: reloadKey,
                        status: 'error',
                        live: buildLiveAuditReports([]),
                        error: jdRes.reason?.message || opsRes.reason?.message || 'Could not load audit findings.',
                    })
                    return
                }
                const combined = mergeFindings(opsRows, jdRows)
                setState({
                    key: reloadKey,
                    status: 'ready',
                    live: buildLiveAuditReports(combined),
                    error: '',
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const current = state.key === reloadKey
    return {
        apiMode,
        status: !apiMode ? 'failed' : current ? state.status : 'loading',
        live: current && state.live ? state.live : buildLiveAuditReports([]),
        error: current ? state.error : '',
        reload: () => setReloadKey((k) => k + 1),
    }
}
