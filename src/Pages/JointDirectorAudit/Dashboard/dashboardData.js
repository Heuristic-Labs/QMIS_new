/** Empty-by-default — invented JD-audit KPIs removed until campus-audit collections hydrate. */
export const KPI_CARDS = []

export const UPCOMING_AUDITS = []

export const CRITICAL_FINDINGS = []

export const COMPLIANCE_SUMMARY = []

export const severityBadgeColor = {
    Critical: 'bg-[#FF000033] text-[#FF0000]',
    High: 'bg-[#FF980033] text-[#FF9800]',
    Medium: 'bg-[#2196F333] text-[#2196F3]',
    Low: 'bg-[#66708533] text-[#667085]',
}

export const AUDIT_TRENDS = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    auditsConducted: [0, 0, 0, 0, 0, 0],
    findingsRaised: [0, 0, 0, 0, 0, 0],
    findingsClosed: [0, 0, 0, 0, 0, 0],
}

export const CHART_COLORS = {
    primary: '#515DEF',
    success: '#4CAF50',
    warning: '#FF9800',
    danger: '#FF5722',
    info: '#2196F3',
}
