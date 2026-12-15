import React, { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import {
    canUseEsslApi,
    getEsslMappingReportApi,
    importEsslMappingsCsvApi,
    listEsslMappingsApi,
} from '../../services/esslApi'

/**
 * Admin/HR mapping queue: PIN → ERP codes, unmapped punch pins, CSV import.
 * Does not delete raw punches. Does not enable ADMS.
 */
export default function EsslMappingQueuePage() {
    const api = canUseEsslApi()
    const [mappings, setMappings] = useState([])
    const [report, setReport] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [importing, setImporting] = useState(false)

    const reload = useCallback(async () => {
        if (!api) return
        setLoading(true)
        setError('')
        try {
            const [rows, rep] = await Promise.all([listEsslMappingsApi(), getEsslMappingReportApi()])
            setMappings(Array.isArray(rows) ? rows : [])
            setReport(rep || null)
        } catch (err) {
            setError(err?.message || 'Mapping report could not be loaded.')
            setMappings([])
            setReport(null)
        } finally {
            setLoading(false)
        }
    }, [api])

    useEffect(() => {
        reload()
    }, [reload])

    const onImport = async (event) => {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        setImporting(true)
        try {
            const result = await importEsslMappingsCsvApi(file, { validateErp: true })
            toast.success(
                `Mapping import: saved ${result?.saved ?? 0}, rejected ${result?.rejected?.length ?? 0}.`,
            )
            await reload()
        } catch (err) {
            toast.error(err?.message || 'Mapping CSV import failed.')
        } finally {
            setImporting(false)
        }
    }

    const missingErp = mappings.filter((row) => !String(row.erpCode || '').trim())
    const pendingPins = report?.pendingPunchPins || []

    return (
        <section className='space-y-5'>
            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6]'>
                <h1 className='text-xl font-semibold text-[#0C1E5B]'>Biometric user mapping</h1>
                <p className='text-sm text-[#667085] mt-1'>
                    Link device PINs to ERP employee / admission codes. Raw punches stay stored even when unmapped.
                    Production ADMS remains off until explicitly approved — prefer the eTimeTrackLite agent path.
                </p>
                {!api ? (
                    <p className='mt-3 text-sm text-amber-700'>Sign in to manage mappings.</p>
                ) : (
                    <div className='mt-4 flex flex-wrap gap-3 items-center'>
                        <label className='inline-flex items-center gap-2 rounded-lg bg-[#515DEF] text-white text-sm px-4 py-2 cursor-pointer'>
                            {importing ? 'Importing…' : 'Import mapping CSV'}
                            <input
                                type='file'
                                accept='.csv,text/csv'
                                className='hidden'
                                disabled={importing}
                                onChange={onImport}
                            />
                        </label>
                        <button
                            type='button'
                            onClick={reload}
                            disabled={loading}
                            className='rounded-lg border border-[#D9D9D9] text-sm px-4 py-2 cursor-pointer disabled:opacity-50'
                        >
                            Refresh
                        </button>
                        <p className='text-xs text-[#667085]'>
                            CSV columns: deviceUserId (or pin), erpCode (or employeeId / admissionNumber), name, kind, deviceSerial
                        </p>
                    </div>
                )}
                {error ? <p role='alert' className='mt-3 text-sm text-rose-600'>{error}</p> : null}
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'>
                {[
                    ['Mappings total', report?.mappingsTotal],
                    ['With ERP code', report?.mappingsWithErpCode],
                    ['Missing ERP code', report?.mappingsMissingErpCode],
                    ['Pending punch pins', report?.pendingPunchCount],
                ].map(([label, value]) => (
                    <div key={label} className='bg-white rounded-2xl border border-[#EEF0F6] p-4 shadow-sm'>
                        <p className='text-xs text-[#667085]'>{label}</p>
                        <p className='text-2xl font-bold text-[#0C1E5B] mt-1'>{value ?? '—'}</p>
                    </div>
                ))}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] overflow-x-auto'>
                <h2 className='text-base font-semibold text-[#0C1E5B] mb-3'>Mappings missing ERP code</h2>
                {loading ? (
                    <p className='text-sm text-[#667085]'>Loading…</p>
                ) : missingErp.length === 0 ? (
                    <p className='text-sm text-[#667085]'>No incomplete mappings in the saved list.</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['PIN', 'Name', 'Kind', 'Serial', 'Department'].map((h) => (
                                    <th key={h} className='px-2 py-2 text-left'>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {missingErp.slice(0, 100).map((row) => (
                                <tr key={`${row.deviceSerial || ''}-${row.deviceUserId}`} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-2 font-mono'>{row.deviceUserId}</td>
                                    <td className='px-2 py-2'>{row.name || '—'}</td>
                                    <td className='px-2 py-2'>{row.kind || '—'}</td>
                                    <td className='px-2 py-2'>{row.deviceSerial || '—'}</td>
                                    <td className='px-2 py-2'>{row.department || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] overflow-x-auto'>
                <h2 className='text-base font-semibold text-[#0C1E5B] mb-3'>Unmapped punch queue</h2>
                {pendingPins.length === 0 ? (
                    <p className='text-sm text-[#667085]'>No pending unmapped raw punches reported.</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['PIN', 'Serial', 'Punched at', 'Raw id'].map((h) => (
                                    <th key={h} className='px-2 py-2 text-left'>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {pendingPins.map((row) => (
                                <tr key={row.id || `${row.biometricPin}-${row.punchedAt}`} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-2 font-mono'>{row.biometricPin}</td>
                                    <td className='px-2 py-2'>{row.deviceSerial || '—'}</td>
                                    <td className='px-2 py-2'>{row.punchedAt || '—'}</td>
                                    <td className='px-2 py-2 font-mono text-xs'>{row.id || '—'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </section>
    )
}
