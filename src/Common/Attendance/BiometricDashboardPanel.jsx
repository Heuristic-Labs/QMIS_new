import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { EnterpriseKpiCard } from '../ui'
import {
    canUseEsslApi,
    getEsslDashboardSummaryApi,
} from '../../services/esslApi'
import {
    getBiometricRows,
    hydrateBiometricFromApi,
} from '../demoDomain/biometric'
import { canUseOpsApi } from '../../services/opsApi'

const dash = (value) => (value === 0 || value ? value : '—')

const connectivityLabel = (code) => {
    switch (String(code || '')) {
        case 'agent_recent':
            return 'Agent heartbeat recent'
        case 'agent_historical':
            return 'Agent punches stored (not proof online now)'
        case 'stored_only':
            return 'Stored punches only (simulator or import)'
        default:
            return 'Live device connectivity pending'
    }
}

/**
 * Role-scoped biometric summary for ERP dashboards.
 * Reuses /essl/dashboard-summary and (for teachers) ops biometric-attendance rows.
 * Never invents Present marks — punch visibility only.
 */
export default function BiometricDashboardPanel({
    audience = 'admin',
    title = 'Biometric attendance',
    biometricPath = '/admin/attendance-and-leave',
    mappingPath = '',
    /** Teacher/coordinator: limit student rows to these admission / student ids. */
    allowedStudentKeys = null,
    className = '',
}) {
    const api = canUseEsslApi()
    const ops = canUseOpsApi()
    const [summary, setSummary] = useState(null)
    const [scoped, setScoped] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const isTeacherAudience = audience === 'teacher' || audience === 'coordinator'
    const studentKeySig = useMemo(
        () => (allowedStudentKeys || []).map((k) => String(k || '').trim().toLowerCase()).filter(Boolean).sort().join('|'),
        [allowedStudentKeys],
    )

    const load = useCallback(async () => {
        if (!api && !ops) {
            setSummary(null)
            setScoped(null)
            setError('')
            return
        }
        setLoading(true)
        setError('')
        try {
            if (isTeacherAudience) {
                if (ops) {
                    const ok = await hydrateBiometricFromApi()
                    if (!ok) {
                        setError('Biometric punches could not be loaded from the server.')
                        setScoped(null)
                        return
                    }
                }
                const today = new Date()
                const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
                const keys = new Set(studentKeySig ? studentKeySig.split('|') : [])
                const rows = getBiometricRows().filter((row) => {
                    if (String(row.date || '').slice(0, 10) !== todayIso) return false
                    const role = String(row.role || row.kind || '').toLowerCase()
                    if (role && !role.includes('student')) return false
                    if (!keys.size) return false
                    const candidates = [
                        row.admissionNumber,
                        row.erpCode,
                        row.employeeId,
                        row.id,
                        row.person,
                    ].map((v) => String(v || '').trim().toLowerCase())
                    return candidates.some((c) => c && keys.has(c))
                })
                const unmapped = rows.filter(
                    (row) =>
                        !row.mapped
                        || String(row.mappingStatus || '').toLowerCase() === 'pending'
                        || String(row.finalStatus || '').toLowerCase() === 'pending mapping',
                )
                setScoped({
                    todayUniqueStudents: rows.length,
                    pendingReview: unmapped.length,
                    latestPunchAt: rows.map((r) => r.lastSync || r.changedAt || '').filter(Boolean).sort().at(-1) || null,
                })
                setSummary(null)
            } else {
                const row = await getEsslDashboardSummaryApi(audience)
                setSummary(row)
                setScoped(null)
            }
        } catch (err) {
            setError(err?.message || 'Biometric summary could not be loaded.')
            setSummary(null)
            setScoped(null)
        } finally {
            setLoading(false)
        }
    }, [api, ops, audience, isTeacherAudience, studentKeySig])

    useEffect(() => {
        load()
    }, [load])

    const cards = useMemo(() => {
        if (isTeacherAudience && scoped) {
            return [
                {
                    title: 'Class students with punches today',
                    value: dash(scoped.todayUniqueStudents),
                    context: 'Unique students in your assigned classes only',
                },
                {
                    title: 'Unresolved / unmapped',
                    value: dash(scoped.pendingReview),
                    context: 'Needs mapping or mentor review',
                },
                {
                    title: 'Latest class punch',
                    value: scoped.latestPunchAt
                        ? new Date(scoped.latestPunchAt).toLocaleString()
                        : '—',
                    context: 'From stored biometric day rows',
                },
            ]
        }
        if (!summary) return []
        if (audience === 'hr') {
            return [
                {
                    title: 'Staff people punched today',
                    value: dash(summary.todayStaffPeople),
                    context: 'Unique staff — not raw punch events',
                },
                {
                    title: 'Staff check-ins detected',
                    value: dash(summary.todayStaffCheckedIn),
                    context: 'Day rows with an in/out punch today',
                },
                {
                    title: 'Unmapped people today',
                    value: dash(summary.todayUnmappedPeople),
                    context: 'PIN not linked to an ERP employee/student',
                },
                {
                    title: 'Last successful ingest',
                    value: summary.latestIngestAt
                        ? new Date(summary.latestIngestAt).toLocaleString()
                        : '—',
                    context: connectivityLabel(summary.liveDeviceConnectivity),
                },
            ]
        }
        if (audience === 'director') {
            return [
                {
                    title: 'Unique people today',
                    value: dash(summary.todayUniquePeople),
                    context: 'Staff + students with a day row today',
                },
                {
                    title: 'Staff / students',
                    value: `${dash(summary.todayStaffPeople)} / ${dash(summary.todayStudentPeople)}`,
                    context: 'Mapped kind on biometric day rows',
                },
                {
                    title: 'Sync health',
                    value: connectivityLabel(summary.liveDeviceConnectivity),
                    context: summary.admsEnabled
                        ? 'ADMS flag on (lab/pilot only until approved)'
                        : 'ADMS disabled — agent/CSV path preferred',
                },
                {
                    title: 'Recently active agents',
                    value: dash(summary.recentlyActiveAgents),
                    context: 'Heartbeat within ~30 minutes',
                },
            ]
        }
        // admin default
        return [
            {
                title: 'Raw punches today',
                value: dash(summary.todayRawPunches),
                context: 'Individual punch events (not unique people)',
            },
            {
                title: 'Unique people today',
                value: dash(summary.todayUniquePeople),
                context: 'Distinct ERP codes / device PINs',
            },
            {
                title: 'Unmapped / ingest errors',
                value: `${dash(summary.todayUnmappedPeople)} / ${dash(summary.ingestErrorCount)}`,
                context: 'Mapping gaps and ingest error records',
            },
            {
                title: 'Latest ingest',
                value: summary.latestIngestAt
                    ? new Date(summary.latestIngestAt).toLocaleString()
                    : '—',
                context: `${connectivityLabel(summary.liveDeviceConnectivity)} · agents ${dash(summary.recentlyActiveAgents)}`,
            },
        ]
    }, [audience, isTeacherAudience, scoped, summary])

    if (!api && !ops) {
        return (
            <section className={`rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs ${className}`}>
                <h3 className='text-sm font-semibold text-slate-900'>{title}</h3>
                <p className='mt-2 text-xs text-slate-500'>
                    Sign in with a backend account to load live biometric summaries.
                </p>
            </section>
        )
    }

    return (
        <section className={`space-y-3 ${className}`}>
            <div className='flex flex-wrap items-center justify-between gap-2'>
                <div>
                    <h3 className='text-sm font-semibold text-slate-900'>{title}</h3>
                    <p className='text-[11px] text-slate-500 mt-0.5'>
                        Stored campus punches only — not automatic Present marks.
                        {summary?.disclaimer || (isTeacherAudience ? ' Class-scoped view.' : '')}
                    </p>
                </div>
                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={load}
                        disabled={loading}
                        className='inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer'
                    >
                        <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                        Refresh
                    </button>
                    {biometricPath ? (
                        <NavLink
                            to={biometricPath}
                            className='text-xs font-semibold text-[#515DEF] hover:underline'
                        >
                            Open punches
                        </NavLink>
                    ) : null}
                    {mappingPath ? (
                        <NavLink
                            to={mappingPath}
                            className='text-xs font-semibold text-[#515DEF] hover:underline'
                        >
                            Mapping queue
                        </NavLink>
                    ) : null}
                </div>
            </div>
            {error ? <p role='alert' className='text-xs text-rose-600'>{error}</p> : null}
            {loading && !cards.length ? (
                <p className='text-xs text-slate-500'>Loading biometric summary…</p>
            ) : (
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
                    {cards.map((card) => (
                        <EnterpriseKpiCard
                            key={card.title}
                            title={card.title}
                            value={card.value}
                            context={card.context}
                        />
                    ))}
                </div>
            )}
            {!loading && !error && !cards.length ? (
                <p className='text-xs text-slate-500 py-4 text-center'>
                    No biometric summary available yet.
                </p>
            ) : null}
        </section>
    )
}
