/** Role navigation shells only — metric values stay empty (not invented KPIs). */
const metric = (label, icon) => ({
    label,
    value: '—',
    context: 'Live counts load on the role dashboard — not invented here',
    icon,
})

const ACADEMIC_BRIEFINGS = {
    teacher: {
        title: 'Teaching day briefing',
        description: 'Classes, submissions and student follow-ups ordered around the next action in today’s teaching work.',
        roleContext: 'Teacher workspace',
        metrics: [
            metric('Classes today', 'people'),
            metric('Attendance pending', 'waiting'),
            metric('Lesson plans in draft', 'documents'),
            metric('Mark entries due', 'risk'),
        ],
        queues: [
            { title: 'Complete today’s attendance', description: 'Submit attendance for the assigned class periods.', owner: 'Teacher', sla: 'Before 16:00', status: 'Pending', to: '/teacher/attendance/class-attendance' },
            { title: 'Finish lesson-plan drafts', description: 'Complete objectives, activities and evidence before submitting.', owner: 'Teacher', sla: 'Tomorrow', status: 'Draft', to: '/teacher/lesson-plan/my-lesson-plan' },
            { title: 'Enter assessment marks', description: 'Validate absent students and maximum marks before submission.', owner: 'Teacher', sla: '2 days', status: 'In progress', to: '/teacher/student-evaluation/mark-entry' },
        ],
        quickActions: [
            { label: 'Open class timetable', to: '/teacher/class/class-routine' },
            { label: 'Create a lesson plan', to: '/teacher/lesson-plan-approval/add' },
            { label: 'Share home learning', to: '/teacher/student-deliverables/home-fun' },
            { label: 'Review my tasks', to: '/teacher/task-management/my-tasks' },
        ],
    },
    coordinator: {
        title: 'Academic coordination briefing',
        description: 'Teaching delivery, review queues and class exceptions that need coordinator attention.',
        roleContext: 'Coordinator workspace',
        metrics: [
            metric('Plans awaiting review', 'approvals'),
            metric('Attendance exceptions', 'risk'),
            metric('Mark sheets in progress', 'documents'),
            metric('Open academic tasks', 'waiting'),
        ],
        queues: [
            { title: 'Review submitted lesson plans', description: 'Check outcomes, activities, evidence and curriculum alignment.', owner: 'Coordinator', sla: '24 hours', status: 'Pending', to: '/coordinator/lesson-plan-approval' },
            { title: 'Resolve attendance exceptions', description: 'Follow up on incomplete or conflicting class attendance.', owner: 'Coordinator', sla: 'Today', status: 'In review', to: '/coordinator/attendance/class-attendance' },
            { title: 'Complete coordinator mark entry', description: 'Validate score limits and absent-student status before submission.', owner: 'Coordinator', sla: '2 days', status: 'In progress', to: '/coordinator/student-evaluation/mark-entry' },
        ],
        quickActions: [
            { label: 'Open class timetable', to: '/coordinator/class/class-routine' },
            { label: 'Review lesson plans', to: '/coordinator/lesson-plan-approval' },
            { label: 'View performance analytics', to: '/coordinator/student-evaluation/analytics' },
            { label: 'Review assigned tasks', to: '/coordinator/task-management/my-tasks' },
        ],
    },
    principal: {
        title: 'School academic operations briefing',
        description: 'Academic delivery, allocations and timetable decisions that need Principal attention today.',
        roleContext: 'Principal workspace',
        metrics: [
            metric('Allocation reviews', 'approvals'),
            metric('Timetable exceptions', 'risk'),
            metric('Academic tasks due', 'waiting'),
            metric('Active teaching staff', 'people'),
        ],
        queues: [
            { title: 'Section assignment', description: 'Principal or Coordinator can place enrolled students in a section; roll numbers are assigned automatically.', owner: 'Principal / Coordinator', sla: 'Today', status: 'Pending', to: '/principal/student-allocation-approval' },
            { title: 'Resolve teacher allocations', description: 'Review subject coverage and timetable load before assignment.', owner: 'Principal', sla: '24 hours', status: 'In review', to: '/principal/academic/teacher-allocation' },
            { title: 'Publish examination timetable', description: 'Validate rooms, clashes and dates before Director submission.', owner: 'Principal', sla: 'This week', status: 'Draft', to: '/principal/examination-timetable' },
        ],
        quickActions: [
            { label: 'Open student database', to: '/principal/user-management/student-database' },
            { label: 'Review employee database', to: '/principal/user-management/employee-database' },
            { label: 'Assign an academic task', to: '/principal/task-management/assign-tasks' },
            { label: 'Open communication inbox', to: '/principal/communication/inbox' },
        ],
    },
    director: {
        title: 'Academic governance briefing',
        description: 'Publication decisions, approval queues and academic risks requiring Director review.',
        roleContext: 'Director workspace',
        metrics: [
            metric('Mark entries pending', 'approvals'),
            metric('Lesson plans pending', 'documents'),
            metric('Timetable approvals', 'waiting'),
            metric('Open escalations', 'risk'),
        ],
        queues: [
            { title: 'Review submitted marks', description: 'Validate assessment results before portal publication.', owner: 'Director', sla: '24 hours', status: 'Pending', to: '/director/mark-entry-approval' },
            { title: 'Review lesson plans', description: 'Check teaching outcomes, evidence and curriculum alignment.', owner: 'Director', sla: '24 hours', status: 'Pending', to: '/director/lesson-plan-approval' },
            { title: 'Decide examination timetables', description: 'Review dates, rooms and clashes submitted by the Principal.', owner: 'Director', sla: '2 days', status: 'In review', to: '/director/examination-approvals' },
        ],
        quickActions: [
            { label: 'Open request approvals', to: '/director/request-approvals' },
            { label: 'Assign a task', to: '/director/task-management/assign-tasks' },
            { label: 'Review escalations', to: '/director/escalation-management' },
            { label: 'Publish an announcement', to: '/director/broadcast' },
        ],
    },
    librarian: {
        title: 'Library service briefing',
        description: 'Circulation, overdue follow-up and collection work ordered around today’s service priorities.',
        roleContext: 'Librarian workspace',
        metrics: [
            metric('Books issued today', 'documents'),
            metric('Returns due today', 'waiting'),
            metric('Overdue items', 'risk'),
            metric('Active members', 'people'),
        ],
        queues: [
            { title: 'Follow up overdue returns', description: 'Review borrowers and send the approved reminder workflow.', owner: 'Librarian', sla: 'Today', status: 'Overdue', to: '/librarian/notifications' },
            { title: 'Complete issue and return records', description: 'Verify borrower, accession number and due date.', owner: 'Librarian', sla: 'Same day', status: 'In progress', to: '/librarian/issued-books/issued-book-list' },
            { title: 'Resolve collection tasks', description: 'Complete cataloguing and stock-verification assignments.', owner: 'Librarian', sla: 'This week', status: 'Pending', to: '/librarian/task-management/my-tasks' },
        ],
        quickActions: [
            { label: 'Issue a book', to: '/librarian/issued-books/add-issued-book' },
            { label: 'Add a catalogue item', to: '/librarian/book-management/add-book' },
            { label: 'Review members', to: '/librarian/members/member-list' },
            { label: 'Open communication inbox', to: '/librarian/communication/inbox' },
        ],
    },
}

export const getAcademicBriefing = (role) => ACADEMIC_BRIEFINGS[role] ?? null
