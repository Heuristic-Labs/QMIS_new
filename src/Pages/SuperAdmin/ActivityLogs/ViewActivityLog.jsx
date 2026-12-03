import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import {
    LOG_TYPES,
    ROUTE_BASE,
    getActivityLogById,
    getViewFields,
    statusBadgeColor,
} from './activityLogsData'
import {
    canUseLiveAuditLogs,
    getCachedLiveAuditById,
    getLiveAuditLogApi,
    mapAuditApiRow,
} from './liveAuditLogs'

const Field = ({ label, value, badge }) => (
    <div className='flex flex-col gap-y-1'>
        <span className='text-base font-medium text-[#808080]'>{label}</span>
        {badge ? (
            <span className={`inline-flex self-start px-2 py-1 rounded-lg text-xs font-semibold ${statusBadgeColor[value] ?? statusBadgeColor.Pending ?? 'bg-[#EDEEF5] text-[#0C1E5B]'}`}>
                {value || '—'}
            </span>
        ) : (
            <span className='text-sm text-[#1E1E1E] whitespace-pre-wrap wrap-break-word'>{value || '—'}</span>
        )}
    </div>
)

const ViewActivityLog = () => {
    const { id } = useParams()
    const [searchParams] = useSearchParams()
    const hintedType = searchParams.get('type') || 'audit-logs'
    const navigate = useNavigate()
    const apiMode = canUseLiveAuditLogs()

    const [detailState, setDetailState] = useState({ id: '', status: 'idle', record: null, error: '' })

    useEffect(() => {
        if (!apiMode || !id) return undefined
        const cached = getCachedLiveAuditById(id)
        if (cached) {
            let cancelled = false
            Promise.resolve().then(() => {
                if (!cancelled) {
                    const resolvedType = hintedType || cached.logType || 'audit-logs'
                    setDetailState({
                        id,
                        status: 'ready',
                        record: { ...cached, logType: LOG_TYPES[resolvedType] ? resolvedType : 'audit-logs' },
                        error: '',
                    })
                }
            })
            return () => {
                cancelled = true
            }
        }

        let cancelled = false
        getLiveAuditLogApi(id)
            .then((row) => {
                if (cancelled) return
                const resolvedType = LOG_TYPES[hintedType] ? hintedType : 'audit-logs'
                setDetailState({
                    id,
                    status: 'ready',
                    record: mapAuditApiRow(row, resolvedType),
                    error: '',
                })
            })
            .catch((err) => {
                if (cancelled) return
                setDetailState({
                    id,
                    status: 'error',
                    record: null,
                    error: err?.message || 'Activity log not found.',
                })
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, hintedType, id])

    const loading = apiMode && detailState.id !== id
    const record = apiMode
        ? (detailState.id === id ? detailState.record : null)
        : getActivityLogById(id)
    const config = record ? (LOG_TYPES[record.logType] || LOG_TYPES['audit-logs']) : null

    if (loading) {
        return (
            <section className='space-y-6'>
                <button
                    type='button'
                    onClick={() => navigate(LOG_TYPES[hintedType]?.route || `${ROUTE_BASE}/login-history`)}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to logs
                </button>
                <div role='status' className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>Loading activity log…</div>
            </section>
        )
    }

    if (!record || !config) {
        return (
            <section className='space-y-6'>
                <button
                    type='button'
                    onClick={() => navigate(LOG_TYPES[hintedType]?.route || `${ROUTE_BASE}/login-history`)}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to logs
                </button>
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    {detailState.error || 'Activity log not found.'}
                </div>
            </section>
        )
    }

    const fields = getViewFields(record)

    return (
        <section className='space-y-6'>
            <button
                type='button'
                onClick={() => navigate(config.route)}
                className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
            >
                <ArrowLeft size={18} />
                Back to {config.label}
            </button>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <p className='text-xs font-semibold uppercase tracking-wide text-[#515DEF]'>{config.label}</p>
                <h1 className='text-2xl font-semibold text-black mt-2'>Activity Log Details</h1>
                <p className='text-sm text-[#667085] mt-1'>{record.timestamp}</p>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black mb-6'>Log information</h2>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                    {fields.map((field) => (
                        <Field key={field.label} label={field.label} value={field.value} badge={field.badge} />
                    ))}
                </div>
            </div>
        </section>
    )
}

export default ViewActivityLog
