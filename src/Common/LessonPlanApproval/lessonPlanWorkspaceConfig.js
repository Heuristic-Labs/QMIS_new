const CONFIG = {
    teacher: {
        routePrefix: '/teacher',
        createRoute: '/teacher/lesson-plan-approval/add',
        fallbackLabel: 'Teacher',
    },
    coordinator: {
        routePrefix: '/coordinator',
        createRoute: '/coordinator/lesson-plan-approval/add',
        listRoute: '/coordinator/lesson-plan/submissions',
        fallbackLabel: 'Coordinator',
    },
}

export const getLessonPlanWorkspaceConfig = (role) => CONFIG[role] ?? null
