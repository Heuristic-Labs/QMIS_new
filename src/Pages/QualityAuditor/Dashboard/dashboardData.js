/** Empty-by-default — invented quality-audit KPIs removed until campus-audit collections hydrate. */
export const KPI_CARDS = []

export const MONTHLY_COMPLIANCE_TREND = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    values: [0, 0, 0, 0, 0, 0],
}

export const DEPARTMENT_COMPLIANCE = []

export const OBSERVATION_STATUS = []

export const AUDIT_COMPLETION = {
    completed: 0,
    total: 0,
    percentage: 0,
}

export const UPCOMING_AUDITS_CALENDAR = []

export const RECENT_ACTIVITY = []

export const activityTypeBadgeColor = {
    'Audit Submitted': 'bg-[#515DEF33] text-[#515DEF]',
    'Observation Raised': 'bg-[#FF980033] text-[#FF9800]',
    'RCA Received': 'bg-[#2196F333] text-[#2196F3]',
    'ATR Approved': 'bg-[#4CAF5033] text-[#4CAF50]',
    'Escalation Closed': 'bg-[#9C27B033] text-[#9C27B0]',
}

export const CHART_COLORS = {
    primary: '#515DEF',
    success: '#4CAF50',
    warning: '#FF9800',
    danger: '#FF5722',
    info: '#2196F3',
    purple: '#9C27B0',
    pie: ['#515DEF', '#FF9800', '#2196F3', '#9C27B0', '#4CAF50'],
}
