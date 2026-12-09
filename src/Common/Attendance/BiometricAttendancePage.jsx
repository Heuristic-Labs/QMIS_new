import React, { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import IntegrationNotice from '../ui/IntegrationNotice'
import { StatusBadge } from '../demoDomain/statusBadge'
import {
    BIOMETRIC_KEY,
    getBiometricRows,
    hydrateBiometricFromApi,
    overrideAttendance,
} from '../demoDomain/biometric'
import { canUseOpsApi } from '../../services/opsApi'
import { runAttendanceSyncApi } from '../../services/attendanceApi'
import { useAuth } from '../../context/AuthContext'

const inputClass = 'border border-[#D9D9D9] rounded-md px-3 py-2 text-sm w-full'

/**
 * Live biometric punches from the campus ops collection.
 * Device sync → attendance conversion is admin/HR only.
 */
export default function BiometricAttendancePage({ canOverride = false }) {
    const { role } = useAuth()
    const roleCode = String(role || '')
        .toLowerCase()
        .replace(/[^a-z]/g, '')
    const canRunSync = ['admin', 'superadmin', 'managingdirector', 'hr', 'humanresources'].includes(roleCode)
    const api = canUseOpsApi()

    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [lastSync, setLastSync] = useState('')
    const [reason, setReason] = useState('Official duty')
    const [syncing, setSyncing] = useState(false)

    const reload = async () => {
        setLoading(true)
        setError('')
        try {
            if (api) {
                const ok = await hydrateBiometricFromApi()
                if (!ok) {
                    setError('Biometric punches could not be loaded from the server.')
                    setRows([])
                    return
                }
            }
            const next = getBiometricRows()
            setRows(next)
            setLastSync(next[0]?.lastSync || next[0]?.changedAt || '')
        } catch (err) {
            setError(err?.message || 'Biometric punches could not be loaded.')
            setRows([])
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        reload()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [api])

    const refresh = async () => {
        await reload()
        toast.success('Biometric punches refreshed from the server.')
    }

    const convertToAttendance = async () => {
        if (!canRunSync) {
            toast.info('Only Admin or HR can convert biometric punches into attendance.')
            return
        }
        setSyncing(true)
        try {
            const summary = await runAttendanceSyncApi({})
            setLastSync(new Date().toISOString())
            toast.success(
                `Attendance sync finished. Students created ${summary?.students?.created ?? 0}, updated ${summary?.students?.updated ?? 0}.`,
            )
            await reload()
        } catch (err) {
            toast.error(err?.message || 'Attendance sync failed.')
        } finally {
            setSyncing(false)
        }
    }

    const override = async (id, status) => {
        if (!canOverride) return
        if (!reason.trim()) {
            toast.error('A reason is required for an override.')
            return
        }
        const result = await overrideAttendance(id, status, 'Class Mentor', reason.trim())
        if (!result?.success) {
            toast.error(result?.message || 'Override could not be saved.')
            return
        }
        setRows(result.rows || getBiometricRows())
        toast.success(`Final status set to ${status}.`)
    }

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold'>Biometric attendance</h2>
                <IntegrationNotice
                    state={api ? 'connected' : 'demo'}
                    title={api ? 'Campus biometric punches' : 'Local biometric store'}
                    description={
                        api
                            ? `Live path: devices push to /iclock/cdata (ADMS) or Admin uploads CSV via /api/v1/essl/import-csv. Rows land in “biometric-attendance”. Last refresh: ${
                                lastSync ? new Date(lastSync).toLocaleString() : 'Not refreshed yet'
                            }. Admin/HR: Convert punches → attendance.`
                            : 'API mode is off. Showing local rows only.'
                    }
                    className='mt-3'
                />
                {error ? <p className='text-sm text-rose-600 mt-2'>{error}</p> : null}
                <div className='mt-3 flex flex-wrap gap-2'>
                    <button
                        type='button'
                        onClick={refresh}
                        disabled={loading}
                        className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                    >
                        Refresh punches
                    </button>
                    {canRunSync ? (
                        <button
                            type='button'
                            onClick={convertToAttendance}
                            disabled={syncing}
                            className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                        >
                            {syncing ? 'Converting…' : 'Convert punches → attendance'}
                        </button>
                    ) : (
                        <p className='text-xs text-slate-500 self-center'>
                            Punch → attendance conversion is Admin / HR only. Use Class Attendance to mark your roster.
                        </p>
                    )}
                </div>
                {canOverride && (
                    <label className='block mt-3 text-sm'>Override reason
                        <input
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                            className={`${inputClass} mt-1 max-w-md`}
                        />
                    </label>
                )}
            </div>
            <div className='bg-white rounded-2xl shadow-md p-4 overflow-x-auto'>
                {loading ? (
                    <p className='text-sm text-slate-500'>Loading biometric punches…</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['Person', 'Date', 'Punch', 'Biometric status', 'Final status', 'Changed by', 'Reason', canOverride ? 'Override' : '']
                                    .filter(Boolean)
                                    .map((label) => (
                                        <th key={label} className='px-2 py-3 text-left'>{label}</th>
                                    ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={canOverride ? 8 : 7} className='px-2 py-6 text-center text-slate-400'>
                                        No biometric punches on the server yet.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.id} className='border-b border-[#f2f4f7]'>
                                        <td className='px-2 py-3'>
                                            <div className='font-medium text-slate-800'>{row.person}</div>
                                            <div className='text-[11px] text-slate-400'>
                                                {[row.role, row.grade && `Gr ${row.grade}`, row.section].filter(Boolean).join(' · ')}
                                            </div>
                                        </td>
                                        <td className='px-2 py-3'>{row.date || '—'}</td>
                                        <td className='px-2 py-3'>
                                            {row.punchTime
                                                || [row.morningCheckIn, row.afternoonCheckIn].filter(Boolean).join(' / ')
                                                || '—'}
                                        </td>
                                        <td className='px-2 py-3'><StatusBadge status={row.biometricStatus || row.dayStatus} /></td>
                                        <td className='px-2 py-3'><StatusBadge status={row.finalStatus || row.dayStatus} /></td>
                                        <td className='px-2 py-3'>{row.changedBy || '—'}</td>
                                        <td className='px-2 py-3'>{row.reason || '—'}</td>
                                        {canOverride && (
                                            <td className='px-2 py-3'>
                                                <div className='flex gap-1 flex-wrap'>
                                                    {['Present', 'Absent', 'Half Day', 'OD'].map((status) => (
                                                        <button
                                                            key={status}
                                                            type='button'
                                                            onClick={() => override(row.id, status)}
                                                            className='text-xs border border-[#515DEF] text-[#515DEF] rounded px-2 py-1 cursor-pointer'
                                                        >
                                                            {status}
                                                        </button>
                                                    ))}
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    )
}
