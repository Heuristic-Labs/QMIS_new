import { useEffect, useState } from 'react'
import { getStudentResultSummary } from '../../../Common/MarkEntryApproval/markEntryApprovalData'
import { buildResultRows, buildResultSummary } from '../../../Common/Results/studentResultsView'
import { canUseResultsApi, getStudentResultsApi } from '../../../services/resultsApi'

/**
 * Published-results summary for the student / parent dashboard.
 * Signed in: the server's published results (a parent's browser never holds the teachers'
 * mark sessions). Browser-only demo: the local approved-marks summary.
 */
export function useStudentResultSummary(studentId) {
    const api = canUseResultsApi()
    const [loaded, setLoaded] = useState({ studentId: null, summary: null, error: '' })

    useEffect(() => {
        if (!api || !studentId) return undefined
        let active = true
        getStudentResultsApi(studentId)
            .then((payload) => {
                if (!active) return
                const summary = payload ? buildResultSummary(payload, buildResultRows(payload)) : null
                setLoaded({ studentId, summary, error: '' })
            })
            .catch((err) => {
                if (active) setLoaded({ studentId, summary: null, error: err?.message || 'Results could not be loaded.' })
            })
        return () => {
            active = false
        }
    }, [api, studentId])

    if (!api) return { ...getStudentResultSummary(studentId), loading: false, error: '' }

    const current = loaded.studentId === studentId ? loaded : null
    const summary = current?.summary
    return {
        examAppeared: summary?.examAppeared || 0,
        averagePercent: summary?.overallPercent ?? 0,
        highestMark: summary?.highestMark || '—',
        highestSubject: summary?.highestSubject || '—',
        overallGrade: summary?.overallGrade || '—',
        loading: !current,
        error: current?.error || '',
    }
}
