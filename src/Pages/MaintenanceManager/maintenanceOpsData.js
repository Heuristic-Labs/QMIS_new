/**
 * Maintenance-only ops seeds and storage keys.
 * Never reuse Housekeeping (schoolerp-housekeeping-* / hk-*) keys.
 * Seeds stay empty so API/local mode never invents sample work orders.
 */

export const MAINT_DUTY_KEY = 'schoolerp-maintenance-duty-v1'
export const MAINT_SCHEDULE_KEY = 'schoolerp-maintenance-schedules-v1'
export const MAINT_CHECKLIST_KEY = 'schoolerp-maintenance-checklists-v1'

export const MAINT_DUTY_SEED = []

export const MAINT_INVENTORY_KEY = 'schoolerp-maintenance-inventory-v1'
export const MAINT_REQUIREMENT_KEY = 'schoolerp-maintenance-inventory-requirements-v1'
export const MAINT_PROCUREMENT_KEY = 'schoolerp-maintenance-procurement-v1'
export const MAINT_REQUEST_KEY = 'schoolerp-maintenance-requests-v1'

export const MAINT_INVENTORY_SEED = []
export const MAINT_REQUIREMENT_SEED = []
export const MAINT_PROCUREMENT_SEED = []
export const MAINT_REQUEST_SEED = []
export const MAINT_SCHEDULE_SEED = []
export const MAINT_CHECKLIST_SEED = []
