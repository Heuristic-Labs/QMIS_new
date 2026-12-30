import React, { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import {
    canUseEsslApi,
    getEsslMappingReportApi,
    importEsslMappingsCsvApi,
    listEsslMappingCandidatesApi,
    listEsslMappingsApi,
    listEsslUnmappedPinsApi,
    mapEsslPinApi,
} from '../../services/esslApi'

const inputClass = 'border border-[#D9D9D9] rounded-md px-3 py-2 text-sm w-full'
const PAGE_SIZE = 25

/**
 * Admin/HR mapping queue: PIN → ERP codes, unmapped punch pins, CSV import.
 * Does not delete raw punches. Does not enable ADMS.
 */
export default function EsslMappingQueuePage() {
    const api = canUseEsslApi()
    const [report, setReport] = useState(null)
    const [mappings, setMappings] = useState({ items: [], total: 0, page: 1, pages: 1 })
    const [unmapped, setUnmapped] = useState({ items: [], total: 0, page: 1, pages: 1, pendingUniquePinCount: 0, pendingRawPunchCount: 0 })
    const [candidates, setCandidates] = useState([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [importing, setImporting] = useState(false)
    const [saving, setSaving] = useState(false)
    const [mappingQuery, setMappingQuery] = useState('')
    const [mappingStatus, setMappingStatus] = useState('')
    const [mappingPage, setMappingPage] = useState(1)
    const [unmappedQuery, setUnmappedQuery] = useState('')
    const [unmappedPage, setUnmappedPage] = useState(1)
    const [pin, setPin] = useState('')
    const [kind, setKind] = useState('Staff')
    const [candidateQuery, setCandidateQuery] = useState('')
    const [erpCode, setErpCode] = useState('')

    const reload = useCallback(async (next = {}) => {
        if (!api) return
        setLoading(true)
        setError('')
        try {
            const mapPage = next.mappingPage ?? mappingPage
            const pinPage = next.unmappedPage ?? unmappedPage
            const [rep, mapped, pending] = await Promise.all([
                getEsslMappingReportApi(),
                listEsslMappingsApi({
                    q: next.mappingQuery ?? mappingQuery,
                    status: next.mappingStatus ?? mappingStatus,
                    page: mapPage,
                    pageSize: PAGE_SIZE,
                }),
                listEsslUnmappedPinsApi({
                    q: next.unmappedQuery ?? unmappedQuery,
                    page: pinPage,
                    pageSize: PAGE_SIZE,
                }),
            ])
            setReport(rep || null)
            setMappings({
                items: Array.isArray(mapped?.items) ? mapped.items : Array.isArray(mapped) ? mapped : [],
                total: mapped?.total ?? (Array.isArray(mapped) ? mapped.length : 0),
                page: mapped?.page ?? mapPage,
                pages: mapped?.pages ?? 1,
            })
            setUnmapped({
                items: Array.isArray(pending?.items) ? pending.items : [],
                total: pending?.total ?? 0,
                page: pending?.page ?? pinPage,
                pages: pending?.pages ?? 1,
                pendingUniquePinCount: pending?.pendingUniquePinCount ?? 0,
                pendingRawPunchCount: pending?.pendingRawPunchCount ?? 0,
            })
        } catch (err) {
            setError(err?.message || 'Mapping report could not be loaded.')
            setReport(null)
        } finally {
            setLoading(false)
        }
    }, [api, mappingPage, mappingQuery, mappingStatus, unmappedPage, unmappedQuery])

    const loadCandidates = useCallback(async () => {
        if (!api) return
        try {
            const data = await listEsslMappingCandidatesApi({ kind, q: candidateQuery, page: 1, pageSize: 50 })
            setCandidates(Array.isArray(data?.items) ? data.items : [])
        } catch (err) {
            toast.error(err?.message || 'ERP list could not be loaded.')
            setCandidates([])
        }
    }, [api, kind, candidateQuery])

    useEffect(() => {
        reload()
    }, [reload])

    useEffect(() => {
        loadCandidates()
    }, [loadCandidates])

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

    const onMapPin = async (event) => {
        event.preventDefault()
        if (!pin.trim() || !erpCode) {
            toast.error('Enter a device PIN and select an ERP employee or student.')
            return
        }
        setSaving(true)
        try {
            await mapEsslPinApi({ deviceUserId: pin.trim(), erpCode, kind })
            toast.success(`PIN ${pin.trim()} mapped to ${erpCode}. Historical punches were reconciled.`)
            setPin('')
            await reload()
        } catch (err) {
            toast.error(err?.message || 'PIN could not be mapped.')
        } finally {
            setSaving(false)
        }
    }

    const missingErp = (mappings.items || []).filter((row) => row.verificationStatus !== 'verified')

    return (
        <section className='space-y-5'>
            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6]'>
                <h1 className='text-xl font-semibold text-[#0C1E5B]'>Biometric user mapping</h1>
                <p className='text-sm text-[#667085] mt-1'>
                    Link device PINs to ERP employee or admission codes. The school PC agent reads eTimeTrackLite.
                    Raw punches stay stored even when unmapped. ADMS stays off.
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
                            onClick={() => reload()}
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
                    ['Verified ERP mappings', report?.mappingsWithErpCode],
                    ['Unresolved mappings', report?.mappingsMissingErpCode],
                    ['Unmapped unique PINs', report?.pendingUniquePinCount],
                    ['Unmapped raw punches', report?.pendingRawPunchCount ?? report?.pendingPunchCount],
                ].map(([label, value]) => (
                    <div key={label} className='bg-white rounded-2xl border border-[#EEF0F6] p-4 shadow-sm'>
                        <p className='text-xs text-[#667085]'>{label}</p>
                        <p className='text-2xl font-bold text-[#0C1E5B] mt-1'>{value ?? '—'}</p>
                    </div>
                ))}
            </div>

            <form onSubmit={onMapPin} className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] space-y-3'>
                <h2 className='text-base font-semibold text-[#0C1E5B]'>Map one device PIN</h2>
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2'>
                    <input
                        value={pin}
                        onChange={(event) => setPin(event.target.value)}
                        placeholder='Device PIN'
                        className={inputClass}
                    />
                    <select value={kind} onChange={(event) => { setKind(event.target.value); setErpCode('') }} className={inputClass}>
                        <option value='Staff'>Staff employee</option>
                        <option value='Student'>Student</option>
                    </select>
                    <input
                        value={candidateQuery}
                        onChange={(event) => setCandidateQuery(event.target.value)}
                        placeholder='Search ERP name or code'
                        className={inputClass}
                    />
                    <select value={erpCode} onChange={(event) => setErpCode(event.target.value)} className={inputClass}>
                        <option value=''>Select authorized ERP record</option>
                        {candidates.map((row) => (
                            <option key={`${row.kind}-${row.erpCode}`} value={row.erpCode}>
                                {row.name} · {row.erpCode}{row.detail ? ` · ${row.detail}` : ''}
                            </option>
                        ))}
                    </select>
                </div>
                <button
                    type='submit'
                    disabled={saving}
                    className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md cursor-pointer disabled:opacity-50'
                >
                    {saving ? 'Saving…' : 'Save PIN mapping'}
                </button>
            </form>

            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] overflow-x-auto'>
                <h2 className='text-base font-semibold text-[#0C1E5B] mb-3'>Saved mappings</h2>
                <div className='mb-3 grid grid-cols-1 md:grid-cols-3 gap-2'>
                    <input
                        value={mappingQuery}
                        onChange={(event) => setMappingQuery(event.target.value)}
                        placeholder='Search PIN, ERP code or name'
                        className={inputClass}
                    />
                    <select value={mappingStatus} onChange={(event) => setMappingStatus(event.target.value)} className={inputClass}>
                        <option value=''>All verification statuses</option>
                        <option value='verified'>Verified</option>
                        <option value='unresolved'>Unresolved</option>
                        <option value='erp_missing'>ERP missing</option>
                    </select>
                    <button
                        type='button'
                        onClick={() => { setMappingPage(1); reload({ mappingPage: 1 }) }}
                        className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer'
                    >
                        Apply mapping filters
                    </button>
                </div>
                {loading ? (
                    <p className='text-sm text-[#667085]'>Loading…</p>
                ) : mappings.items.length === 0 ? (
                    <p className='text-sm text-[#667085]'>No saved mappings match this filter.</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['PIN', 'ERP name', 'ERP code', 'Kind', 'School name', 'Serial', 'Verification'].map((h) => (
                                    <th key={h} className='px-2 py-2 text-left'>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {mappings.items.map((row) => (
                                <tr key={`${row.deviceSerial || ''}-${row.deviceUserId}`} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-2 font-mono'>{row.deviceUserId}</td>
                                    <td className='px-2 py-2'>{row.erpName || row.name || 'Unresolved'}</td>
                                    <td className='px-2 py-2'>{row.erpCode || row.employeeCode || row.admissionNumber || '—'}</td>
                                    <td className='px-2 py-2'>{row.kind || '—'}</td>
                                    <td className='px-2 py-2'>{row.schoolName || '—'}</td>
                                    <td className='px-2 py-2'>{row.deviceSerial || '—'}</td>
                                    <td className='px-2 py-2'>{row.verificationStatus || 'unresolved'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                <div className='mt-3 flex justify-between text-sm text-slate-600'>
                    <span>{mappings.total} saved mappings</span>
                    <div className='flex gap-2'>
                        <button type='button' disabled={mappingPage <= 1} onClick={() => { const next = mappingPage - 1; setMappingPage(next); reload({ mappingPage: next }) }} className='border rounded-md px-3 py-1 disabled:opacity-50'>Previous</button>
                        <span>Page {mappings.page} of {mappings.pages}</span>
                        <button type='button' disabled={mappingPage >= mappings.pages} onClick={() => { const next = mappingPage + 1; setMappingPage(next); reload({ mappingPage: next }) }} className='border rounded-md px-3 py-1 disabled:opacity-50'>Next</button>
                    </div>
                </div>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] overflow-x-auto'>
                <h2 className='text-base font-semibold text-[#0C1E5B] mb-3'>Unresolved saved rows</h2>
                {missingErp.length === 0 ? (
                    <p className='text-sm text-[#667085]'>No incomplete mappings on this page.</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['PIN', 'School name', 'Kind', 'Serial', 'Verification'].map((h) => (
                                    <th key={h} className='px-2 py-2 text-left'>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {missingErp.map((row) => (
                                <tr key={`missing-${row.deviceSerial || ''}-${row.deviceUserId}`} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-2 font-mono'>{row.deviceUserId}</td>
                                    <td className='px-2 py-2'>{row.schoolName || 'Unresolved'}</td>
                                    <td className='px-2 py-2'>{row.kind || '—'}</td>
                                    <td className='px-2 py-2'>{row.deviceSerial || '—'}</td>
                                    <td className='px-2 py-2'>{row.verificationStatus}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            <div className='bg-white rounded-2xl shadow-md p-5 border border-[#EEF0F6] overflow-x-auto'>
                <h2 className='text-base font-semibold text-[#0C1E5B] mb-3'>Unmapped punch queue</h2>
                <p className='text-xs text-[#667085] mb-3'>
                    Grouped by unique device PIN. {unmapped.pendingUniquePinCount} unique PINs · {unmapped.pendingRawPunchCount} raw punches.
                </p>
                <div className='mb-3 flex gap-2'>
                    <input
                        value={unmappedQuery}
                        onChange={(event) => setUnmappedQuery(event.target.value)}
                        placeholder='Search PIN or serial'
                        className={inputClass}
                    />
                    <button
                        type='button'
                        onClick={() => { setUnmappedPage(1); reload({ unmappedPage: 1 }) }}
                        className='border border-[#515DEF] text-[#515DEF] text-sm px-4 py-2 rounded-md cursor-pointer'
                    >
                        Search queue
                    </button>
                </div>
                {unmapped.items.length === 0 ? (
                    <p className='text-sm text-[#667085]'>No pending unmapped PINs reported.</p>
                ) : (
                    <table className='w-full text-sm'>
                        <thead className='text-xs bg-[#EDEEF5]'>
                            <tr>
                                {['PIN', 'Punch count', 'Machine serials', 'Latest punch', 'School name', 'Status'].map((h) => (
                                    <th key={h} className='px-2 py-2 text-left'>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {unmapped.items.map((row) => (
                                <tr key={row.deviceUserId} className='border-b border-[#f2f4f7]'>
                                    <td className='px-2 py-2 font-mono'>{row.deviceUserId}</td>
                                    <td className='px-2 py-2'>{row.punchCount}</td>
                                    <td className='px-2 py-2'>{(row.deviceSerials || []).join(', ') || '—'}</td>
                                    <td className='px-2 py-2'>{row.latestPunchAt || '—'}</td>
                                    <td className='px-2 py-2'>{row.schoolName || 'Unresolved'}</td>
                                    <td className='px-2 py-2'>Pending mapping</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                <div className='mt-3 flex justify-between text-sm text-slate-600'>
                    <span>{unmapped.total} unique unmapped PINs</span>
                    <div className='flex gap-2'>
                        <button type='button' disabled={unmappedPage <= 1} onClick={() => { const next = unmappedPage - 1; setUnmappedPage(next); reload({ unmappedPage: next }) }} className='border rounded-md px-3 py-1 disabled:opacity-50'>Previous</button>
                        <span>Page {unmapped.page} of {unmapped.pages}</span>
                        <button type='button' disabled={unmappedPage >= unmapped.pages} onClick={() => { const next = unmappedPage + 1; setUnmappedPage(next); reload({ unmappedPage: next }) }} className='border rounded-md px-3 py-1 disabled:opacity-50'>Next</button>
                    </div>
                </div>
            </div>
        </section>
    )
}
