import { ensureSeed, nextSerial, saveJson } from './storage'
import { addRequirement } from './inventory'

export const DUTY_KEY = 'schoolerp-housekeeping-duty-v1'
export const SCHEDULE_KEY = 'schoolerp-housekeeping-schedules-v1'
export const SOM_KEY = 'schoolerp-housekeeping-som-v1'
export const RO_KEY = 'schoolerp-housekeeping-ro-testing-v1'
/** LOST_SEED retired — HK Lost & Found uses live LostFoundRegister (`/ops/lost-found`). */
export const LOST_KEY = 'schoolerp-housekeeping-lost-found-v1'

/** Empty-by-default — never invent HK duty / schedule / SOM / RO sample rows. */
export const DUTY_SEED = []
export const SCHEDULE_SEED = []
export const SOM_SEED = []
export const RO_SEED = []

export function getDuties() {
    return ensureSeed(DUTY_KEY, DUTY_SEED)
}

export function getSchedules() {
    return ensureSeed(SCHEDULE_KEY, SCHEDULE_SEED)
}

export function ensureTodayOccurrences(today = new Date()) {
    const iso = today.toISOString().slice(0, 10)
    const schedules = getSchedules().filter((item) => item.status === 'Active')
    const duties = getDuties()
    const created = []
    schedules.forEach((schedule) => {
        const due = schedule.frequency === 'DAILY'
            || (schedule.frequency === 'WEEKLY' && today.getDay() === Number(schedule.weekday ?? 1))
            || (schedule.frequency === 'MONTHLY' && today.getDate() === Number(schedule.dayOfMonth ?? 1))
        if (!due) return
        const marker = `${schedule.id}-${iso}`
        if (duties.some((duty) => duty.occurrenceKey === marker)) return
        created.push({
            id: nextSerial('DUTY-2026-', [...duties, ...created], 'id'),
            occurrenceKey: marker,
            staff: schedule.staff,
            area: schedule.area,
            dutyType: schedule.name,
            assignedBy: 'Recurring Schedule',
            date: iso,
            startTime: '07:00',
            endTime: '15:00',
            priority: 'Normal',
            instructions: `${schedule.frequency} occurrence generated when the app opened.`,
            remarks: '',
            status: 'Assigned',
        })
    })
    if (created.length) saveJson(DUTY_KEY, [...created, ...duties])
    return getDuties()
}

export function completeDuty(id, remarks) {
    const duties = getDuties().map((duty) => (
        duty.id === id ? { ...duty, status: 'Completed', remarks } : duty
    ))
    saveJson(DUTY_KEY, duties)
    return duties
}

export function submitHousekeepingRequirement(input) {
    return addRequirement({ ...input, department: 'Housekeeping', requestedBy: input.requestedBy || 'Housekeeping Manager' })
}
