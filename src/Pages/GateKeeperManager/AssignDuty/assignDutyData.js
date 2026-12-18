/**
 * Gate Keeper Manager / Gate Keeper duty list SoT.
 * Prefer campus ops gate-duty-assignments via gateDutyData (never invent rows under API auth).
 */
export {
    GATE_DUTY_ASSIGNMENTS_KEY as DUTIES_STORAGE_KEY,
    getGateDutyAssignments,
    getMyGateDuties,
    hydrateGateDutyAssignmentsFromApi,
    saveGateDutyAssignments,
    upsertGateDutyAssignment,
} from './gateDutyData.js'

import {
    getGateDutyAssignments,
    hydrateGateDutyAssignmentsFromApi,
    saveGateDutyAssignments,
} from './gateDutyData.js'

/** @deprecated Demo fixture — kept empty for import compatibility; never seed under API. */
export const DEFAULT_GATEKEEPER_DUTIES = []

/** Synchronous read — empty until hydrate when campus API is on. */
export const loadDuties = () => getGateDutyAssignments()

export const hydrateDutiesFromApi = () => hydrateGateDutyAssignmentsFromApi()

export const persistDuties = (rows) => saveGateDutyAssignments(rows)
