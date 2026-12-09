/** Static fixtures retired — live KPIs come from Joint Director `liveDashboardLoader.js`. */

export const KPI_CARDS = []

export const DEPARTMENT_SUMMARIES = []

export const PENDING_APPROVALS = []

export const CRITICAL_ALERTS = []

export const RECENT_ESCALATIONS = []

export const priorityBadgeColor = {
    Critical: 'bg-[#FF000033] text-[#FF0000]',
    High: 'bg-[#FF980033] text-[#FF9800]',
    Medium: 'bg-[#2196F333] text-[#2196F3]',
    Low: 'bg-[#66708533] text-[#667085]',
}

export const OPERATIONS_TREND = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    approvals: [0, 0, 0, 0, 0, 0, 0],
    escalations: [0, 0, 0, 0, 0, 0, 0],
    tasks: [0, 0, 0, 0, 0, 0, 0],
}

export const APPROVALS_BY_DEPARTMENT = []

export const ESCALATIONS_BY_PRIORITY = [
    { name: 'Critical', value: 0 },
    { name: 'High', value: 0 },
    { name: 'Medium', value: 0 },
    { name: 'Low', value: 0 },
]

export const ALERTS_BY_DEPARTMENT = []

export const DEPARTMENT_WORKLOAD = []

export const CHART_COLORS = {
    primary: '#515DEF',
    success: '#4CAF50',
    warning: '#FF9800',
    danger: '#FF5722',
    info: '#2196F3',
    palette: ['#515DEF', '#4CAF50', '#FF9800', '#FF5722', '#2196F3', '#9C27B0'],
}
