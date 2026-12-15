import { ensureSeed, nextSerial, saveJson } from './storage'

export const MAINTENANCE_DUTY_KEY = 'schoolerp-maintenance-duty-v1'
export const MAINTENANCE_SCHEDULE_KEY = 'schoolerp-maintenance-schedules-v1'
export const EQUIPMENT_INSPECTION_KEY = 'schoolerp-maintenance-inspections-v1'

export const MAINTENANCE_DUTY_SEED = []

export const MAINTENANCE_SCHEDULE_SEED = []

export const EQUIPMENT_INSPECTION_SEED = []

export function getMaintenanceDuties() {
    return ensureSeed(MAINTENANCE_DUTY_KEY, MAINTENANCE_DUTY_SEED)
}

export function saveMaintenanceDuty(record) {
    const list = getMaintenanceDuties()
    const id = record.id || nextSerial('DUTY-MNT-2026-', list)
    const row = { ...record, id }
    const index = list.findIndex((x) => x.id === id)
    if (index >= 0) {
        list[index] = row
    } else {
        list.push(row)
    }
    saveJson(MAINTENANCE_DUTY_KEY, list)
    return row
}

export function getMaintenanceSchedules() {
    return ensureSeed(MAINTENANCE_SCHEDULE_KEY, MAINTENANCE_SCHEDULE_SEED)
}

export function getEquipmentInspections() {
    return ensureSeed(EQUIPMENT_INSPECTION_KEY, EQUIPMENT_INSPECTION_SEED)
}

