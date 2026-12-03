import React, { useEffect, useState } from 'react'
import { Activity, RefreshCw } from 'lucide-react'
import { IntegrationNotice, StatusBadge } from '../../../Common/ui'
import { getAccessToken, getApiBaseUrl, isApiAuthEnabled } from '../../../services/apiClient'
import { loadLiveSuperAdminDashboard } from '../Dashboard/liveDashboardLoader'

const ModuleHealthPage = () => {
    const apiMode = isApiAuthEnabled() && Boolean(getAccessToken())
    const [reloadKey, setReloadKey] = useState(0)
    const [state, setState] = useState({
        key: -1,
        status: 'idle',
        healthOk: null,
        snapshot: null,
        error: '',
    })

    useEffect(() => {
        if (!apiMode) return undefined
        let cancelled = false
        const healthUrl = `${getApiBaseUrl().replace(/\/api\/v1$/, '')}/health`
        Promise.allSettled([
            fetch(healthUrl).then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`)))),
            loadLiveSuperAdminDashboard('6m'),
        ])
            .then(([healthRes, dashRes]) => {
                if (cancelled) return
                const healthOk = healthRes.status === 'fulfilled' && healthRes.value?.status === 'ok'
                const snapshot = dashRes.status === 'fulfilled' ? dashRes.value : null
                const err = dashRes.status === 'rejected'
                    ? (dashRes.reason?.message || 'Failed to load module health.')
                    : ''
                setState({
                    key: reloadKey,
                    status: err && !snapshot ? 'error' : 'ready',
                    healthOk,
                    snapshot,
                    error: err,
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, reloadKey])

    const current = state.key === reloadKey
    const loading = apiMode && (!current || state.status === 'loading')
    const modules = state.snapshot?.moduleHealth || []
    const inventoryAlerts = state.snapshot?.inventoryAlerts || []

    return (
        <section className='space-y-6'>
            <div className='bg-white rounded-2xl shadow-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                <div className='flex items-center gap-3'>
                    <span className='flex size-10 items-center justify-center rounded-xl bg-[#515DEF]/15 text-[#515DEF]'>
                        <Activity size={20} />
                    </span>
                    <div>
                        <h1 className='text-2xl font-semibold text-black'>System & Module Health</h1>
                        <p className='text-sm text-[#667085] mt-0.5'>
                            Live backend health check, PostgreSQL module availability, and active inventory alerts.
                        </p>
                    </div>
                </div>
                {apiMode && (
                    <button
                        type='button'
                        onClick={() => setReloadKey((k) => k + 1)}
                        disabled={loading}
                        className='inline-flex items-center gap-2 self-start rounded-lg border border-[#D9D9D9] px-4 py-2 text-sm font-medium text-[#1E1E1E] hover:bg-[#F2F4F7] cursor-pointer disabled:opacity-60'
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                )}
            </div>

            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Server & PostgreSQL Module Health' : 'Sign in for live system health'}
                description={apiMode
                    ? `API /health probe: ${loading ? 'checking…' : state.healthOk ? 'OK (200)' : 'Unreachable'}${state.snapshot?.asOf ? ` · As of ${state.snapshot.asOf}` : ''}`
                    : 'Live health diagnostics require an authenticated backend session.'}
            />

            {state.error && (
                <div role='alert' className='rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800'>
                    {state.error}
                </div>
            )}

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <h2 className='text-xl font-semibold mb-4'>Campus Modules</h2>
                <table className='w-full text-sm text-left'>
                    <thead className='text-xs bg-[#EDEEF5] uppercase text-[#0C1E5B]'>
                        <tr>
                            <th className='px-3 py-3 rounded-s-lg'>Module</th>
                            <th className='px-3 py-3'>Status</th>
                            <th className='px-3 py-3'>Score</th>
                            <th className='px-3 py-3 rounded-e-lg'>Live Metric</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={4} className='px-3 py-6 text-center text-[#667085]'>Checking module status…</td>
                            </tr>
                        ) : modules.length === 0 ? (
                            <tr>
                                <td colSpan={4} className='px-3 py-6 text-center text-[#667085]'>No module telemetry loaded.</td>
                            </tr>
                        ) : (
                            modules.map((m) => (
                                <tr key={m.module} className='border-b border-[#f2f4f7] text-[#667085]'>
                                    <td className='px-3 py-3 font-medium text-[#1E1E1E]'>{m.module}</td>
                                    <td className='px-3 py-3'>
                                        <StatusBadge status={m.status} label={m.status} />
                                    </td>
                                    <td className='px-3 py-3'>{m.score == null ? '—' : `${m.score}%`}</td>
                                    <td className='px-3 py-3'>{m.detail || '—'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                <h2 className='text-xl font-semibold mb-4'>Active Inventory Alerts</h2>
                <table className='w-full text-sm text-left'>
                    <thead className='text-xs bg-[#EDEEF5] uppercase text-[#0C1E5B]'>
                        <tr>
                            <th className='px-3 py-3 rounded-s-lg'>Department / Category</th>
                            <th className='px-3 py-3'>Item</th>
                            <th className='px-3 py-3'>Alert</th>
                            <th className='px-3 py-3 rounded-e-lg'>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={4} className='px-3 py-6 text-center text-[#667085]'>Checking inventory alerts…</td>
                            </tr>
                        ) : inventoryAlerts.length === 0 ? (
                            <tr>
                                <td colSpan={4} className='px-3 py-6 text-center text-[#667085]'>No low-stock or out-of-stock alerts in PostgreSQL.</td>
                            </tr>
                        ) : (
                            inventoryAlerts.map((row, idx) => (
                                <tr key={`${row.item}-${idx}`} className='border-b border-[#f2f4f7] text-[#667085]'>
                                    <td className='px-3 py-3'>{row.department}</td>
                                    <td className='px-3 py-3 font-medium text-[#1E1E1E]'>{row.item}</td>
                                    <td className='px-3 py-3'>{row.alertType}</td>
                                    <td className='px-3 py-3'>
                                        <StatusBadge status={row.status} label={row.status} />
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    )
}

export default ModuleHealthPage
