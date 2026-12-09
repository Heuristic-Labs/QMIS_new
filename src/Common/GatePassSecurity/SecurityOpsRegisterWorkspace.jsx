import React, { useEffect, useMemo, useState } from 'react'
import { IntegrationNotice, DataTable } from '../ui'
import {
    getCampusLoadState,
    getCampusMemory,
    hydrateCampusKey,
    usesCampusApiForKey,
} from '../../services/campusJsonStore'
import { isApiAuthEnabled } from '../../services/apiClient'
import {
    SECURITY_HANDOVER_KEY,
    SECURITY_REGISTERS_KEY,
    SECURITY_VENDORS_KEY,
} from '../demoDomain/securitySeeds'

const MODE_CONFIG = {
    registers: {
        key: SECURITY_REGISTERS_KEY,
        title: 'Inward / Outward registers',
        description: 'Gate material and document inward/outward entries from /ops/gate-registers.',
        columns: [
            { key: 'id', label: 'ID', required: true },
            { key: 'type', label: 'Type' },
            { key: 'date', label: 'Date' },
            { key: 'party', label: 'Party' },
            { key: 'purpose', label: 'Purpose' },
            { key: 'item', label: 'Item' },
            { key: 'handledBy', label: 'Handled by' },
        ],
    },
    handover: {
        key: SECURITY_HANDOVER_KEY,
        title: 'Shift handover log',
        description: 'Duty handovers from /ops/gate-handover.',
        columns: [
            { key: 'id', label: 'ID', required: true },
            { key: 'shift', label: 'Shift' },
            { key: 'outgoingStaff', label: 'Outgoing' },
            { key: 'incomingStaff', label: 'Incoming' },
            { key: 'dateTime', label: 'When' },
            { key: 'status', label: 'Status' },
            { key: 'notes', label: 'Notes' },
        ],
    },
    vendors: {
        key: SECURITY_VENDORS_KEY,
        title: 'Gate vendor register',
        description: 'Approved security / AMC vendors from /ops/gate-vendors.',
        columns: [
            { key: 'id', label: 'ID', required: true },
            { key: 'vendorName', label: 'Vendor' },
            { key: 'company', label: 'Company' },
            { key: 'contact', label: 'Contact' },
            { key: 'purpose', label: 'Purpose' },
            { key: 'status', label: 'Status' },
        ],
    },
}

export default function SecurityOpsRegisterWorkspace({ mode = 'registers' }) {
    const config = MODE_CONFIG[mode] || MODE_CONFIG.registers
    const campusApi = usesCampusApiForKey(config.key)
    const apiAuth = isApiAuthEnabled()
    const [rows, setRows] = useState([])
    const [hydrating, setHydrating] = useState(() => campusApi)

    useEffect(() => {
        let cancelled = false
        if (!campusApi) {
            setRows([])
            setHydrating(false)
            return undefined
        }
        setHydrating(true)
        hydrateCampusKey(config.key, []).finally(() => {
            if (cancelled) return
            setRows(getCampusMemory(config.key) || [])
            setHydrating(false)
        })
        return () => { cancelled = true }
    }, [campusApi, config.key])

    const loadState = useMemo(() => getCampusLoadState(config.key), [config.key, rows, hydrating])
    const noticeState = campusApi
        ? (hydrating || loadState.status === 'loading' ? 'syncing' : loadState.status === 'failed' ? 'failed' : 'connected')
        : 'failed'

    return (
        <section className='space-y-5'>
            <div className='rounded-2xl bg-white p-4 shadow-md sm:p-5'>
                <h2 className='text-xl font-semibold text-[var(--erp-ink)]'>{config.title}</h2>
                <p className='mt-1 text-sm text-[var(--erp-slate)]'>{config.description}</p>
                <IntegrationNotice
                    state={noticeState}
                    className='mt-4'
                    title={campusApi ? `Connected to ${config.title.toLowerCase()}` : 'Security ops API unavailable'}
                    description={campusApi
                        ? 'Empty until the campus collection has rows. Demo seeds are not injected under API auth.'
                        : apiAuth
                            ? 'Sign in with ops API access to load this register. Invented demo rows are not shown.'
                            : 'Ops API auth is required for this security register.'}
                />
            </div>
            <div className='overflow-hidden rounded-2xl bg-white shadow-md'>
                <DataTable
                    caption={config.title}
                    rows={rows}
                    columns={config.columns}
                    rowKey='id'
                    emptyTitle={hydrating ? 'Loading…' : 'No records'}
                    emptyDescription={campusApi
                        ? 'The campus collection is empty or still hydrating.'
                        : 'No local demo rows are shown while API auth is expected.'}
                />
            </div>
        </section>
    )
}
