/** Coordinator identity comes from auth / HR — no offline demo profile. */
export const COORDINATOR_INFO = {
    employeeId: '',
    coordinatorName: '',
    role: '',
    wing: '',
    supervisedGrades: [],
}

export const WEEKLY_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const TIME_SLOTS = [
    { time: '09:00 AM -\n09:45 AM', label: '09:00 AM - 09:45 AM' },
    { time: '09:45 AM -\n10:30 AM', label: '09:45 AM - 10:30 AM' },
    { time: '10:45 AM -\n11:30 AM', label: '10:45 AM - 11:30 AM' },
    { time: '11:30 AM -\n12:15 PM', label: '11:30 AM - 12:15 PM' },
    { time: '01:15 PM -\n02:00 PM', label: '01:15 PM - 02:00 PM' },
]

/** Own schedule / supervised lists hydrate from timetable + allocation APIs — blank offline. */
export const COORDINATOR_OWN_SCHEDULE = {}

export const SUPERVISED_CLASSES_LIST = []

export const SUPERVISED_TEACHERS_LIST = []

export const SUPERVISED_SCHEDULES_BY_CLASS = {}
