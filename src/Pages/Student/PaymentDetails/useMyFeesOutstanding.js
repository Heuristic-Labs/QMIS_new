import { useEffect, useState } from 'react'
import { pullMyFees } from '../../../services/financeApi'
import { isApiFinanceEnabled, getAccessToken } from '../../../services/apiClient'
import { formatCurrency } from '../../AccountHead/financeDomain/financeHelpers'

/**
 * Outstanding fee total for the active student/parent child from GET /finance/my-fees.
 */
export function useMyFeesOutstanding(studentId, admissionNumber) {
    const apiMode = isApiFinanceEnabled() && Boolean(getAccessToken())
    const [state, setState] = useState({
        loading: Boolean(apiMode),
        error: '',
        outstanding: null,
        label: '—',
        change: 'Not loaded',
        cleared: false,
    })

    useEffect(() => {
        if (!apiMode) {
            setState({
                loading: false,
                error: '',
                outstanding: null,
                label: '—',
                change: 'API off',
                cleared: false,
            })
            return undefined
        }
        let cancelled = false
        setState((prev) => ({ ...prev, loading: true, error: '' }))
        pullMyFees()
            .then((payload) => {
                if (cancelled) return
                const ledger = payload?.data || payload || {}
                const students = Array.isArray(ledger.students) ? ledger.students : []
                const admission = String(admissionNumber || '').trim()
                const match = students.find((row) => (
                    String(row.id) === String(studentId)
                    || String(row.admissionNo || '') === admission
                    || String(row.admissionNumber || '') === admission
                )) || students[0]
                const installments = (ledger.installments || []).filter((row) => (
                    !match ? false : String(row.studentId) === String(match.id)
                ))
                const outstanding = installments.reduce(
                    (sum, row) => sum + Number(row.balanceAmount ?? row.balance ?? 0),
                    0,
                )
                const cleared = outstanding <= 0
                setState({
                    loading: false,
                    error: '',
                    outstanding,
                    label: formatCurrency(outstanding),
                    change: cleared ? 'All cleared' : 'Outstanding',
                    cleared,
                })
            })
            .catch((error) => {
                if (cancelled) return
                setState({
                    loading: false,
                    error: error?.message || 'Fee dues unavailable',
                    outstanding: null,
                    label: '—',
                    change: 'Not loaded',
                    cleared: false,
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, studentId, admissionNumber])

    return { ...state, apiMode }
}
