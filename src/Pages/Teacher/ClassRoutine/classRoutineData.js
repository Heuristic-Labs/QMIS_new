export const TEACHER_TIMETABLE_INFO = {
    employeeId: '',
    teacherName: '',
    subject: '',
}

export const WEEKLY_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const TIME_SLOTS = []

/** Empty until loaded from approved class-timetables. */
export const WEEKLY_SCHEDULE = {}

export const SUBJECT_COLORS = {
    Mathematics: 'bg-blue-50 text-blue-700 border border-blue-100',
    Physics: 'bg-purple-50 text-purple-700 border border-purple-100',
    Chemistry: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
    Biology: 'bg-teal-50 text-teal-700 border border-teal-100',
    English: 'bg-rose-50 text-rose-700 border border-rose-100',
    'Social Studies': 'bg-amber-50 text-amber-700 border border-amber-100',
    'Computer Science': 'bg-cyan-50 text-cyan-700 border border-cyan-100',
    'Hindi / Regional': 'bg-orange-50 text-orange-700 border border-orange-100',
    'Physical Education': 'bg-lime-50 text-lime-700 border border-lime-100',
    'Library & Reading': 'bg-indigo-50 text-indigo-700 border border-indigo-100',
    'Co-Curricular / Clubs': 'bg-fuchsia-50 text-fuchsia-700 border border-fuchsia-100',
}

export const ALLOTTED_CLASS_INFO = {
    className: '',
    classTeacher: '',
    room: '',
    totalStudents: 0,
    academicYear: '',
}

/** Empty until loaded from approved class-timetables. */
export const ALLOTTED_CLASS_SCHEDULE = {}
