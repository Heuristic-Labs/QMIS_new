/**
 * ORPHAN / QUARANTINED — not linked from Gate Keeper routes.
 * Live gate-pass UI: Common/GatePassSecurity/GatePassSecurityWorkspace via
 * /gate-keeper/gate-pass-list and EnterpriseOperationsRoutes.
 * Kept for reference only; do not re-wire without replacing hardcoded demo rows.
 */
import React from 'react'
import { IntegrationNotice } from '../../../Common/ui'

const GatePassList = () => (
    <section className='space-y-4 p-4'>
        <IntegrationNotice
            state='failed'
            title='Orphan screen — not routed'
            description='This legacy Gate Pass list is quarantined. Use Gate Pass & Campus Security (/gate-keeper/gate-pass-list) instead.'
        />
    </section>
)

export default GatePassList
