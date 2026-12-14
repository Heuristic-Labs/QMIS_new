/** Navigation shells only — no invented KPI counts or fake schedule rows. */
const buildDashboard = (routePrefix) => ({
    priorities: [
        { key: 'today', label: 'Today', value: 'Timetable', context: 'Open the class timetable for today', status: 'info', to: `${routePrefix}/class/timetable-list` },
        { key: 'due-work', label: 'Due work', value: 'Home learning', context: 'Review assigned materials when published', status: 'info', to: `${routePrefix}/student-deliverables/home-fun` },
        { key: 'attendance', label: 'Attendance', value: 'Records', context: 'Daily records and term report', status: 'info', to: `${routePrefix}/class/attendance-report` },
        { key: 'results', label: 'Results', value: 'Published only', context: 'Director-approved assessment results', status: 'info', to: `${routePrefix}/student-evaluation/exam-result` },
        { key: 'payments', label: 'Payments', value: 'Fees', context: 'Fee schedule and payment status', status: 'info', to: `${routePrefix}/payment/fees-payment` },
    ],
    today: [],
})

export const getStudentGuardianDashboardData = (routePrefix) => (
    routePrefix === '/student' || routePrefix === '/parent'
        ? buildDashboard(routePrefix)
        : null
)
