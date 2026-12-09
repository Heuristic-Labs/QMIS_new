/**
 * ORPHAN / QUARANTINED — not linked from Gate Keeper routes.
 * Live create/clearance UI: GatePassSecurityWorkspace (live-gate / material tabs).
 * Kept for reference only; do not re-wire without an API-backed create flow.
 */
import React from 'react'
import { IntegrationNotice } from '../../../Common/ui'

const AddGatePass = () => (
    <section className='space-y-4 p-4'>
        <IntegrationNotice
            state='failed'
            title='Orphan screen — not routed'
            description='This legacy Add Gate Pass form is quarantined. Use Gate Pass & Campus Security instead.'
        />
    </section>
)

export default AddGatePass
