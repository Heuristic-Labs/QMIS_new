export const REPORT_TYPES = [
    'Ticket Resolution Report',
    'Asset Utilization Report',
    'Damaged Assets Report',
    'Renewed Licenses Report',
]

export const TICKET_RESOLUTION_REPORT = []
export const ASSET_UTILIZATION_REPORT = []
export const DAMAGED_ASSETS_REPORT = []
export const RENEWED_LICENSES_REPORT = []

export const priorityBadgeColor = {
    Low: 'bg-[#2196F333] text-[#2196F3]',
    Medium: 'bg-[#FF980033] text-[#FF9800]',
    High: 'bg-[#FF572233] text-[#FF5722]',
    Critical: 'bg-[#FF000033] text-[#FF0000]',
}

export const ticketStatusBadgeColor = {
    Open: 'bg-[#FF980033] text-[#FF9800]',
    'In Progress': 'bg-[#2196F333] text-[#2196F3]',
    Closed: 'bg-[#4CAF5033] text-[#4CAF50]',
}

export const usageStatusBadgeColor = {
    'In Use': 'bg-[#4CAF5033] text-[#4CAF50]',
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    Idle: 'bg-[#FF980033] text-[#FF9800]',
}

export const damageStatusBadgeColor = {
    Reported: 'bg-[#FF980033] text-[#FF9800]',
    'Under Repair': 'bg-[#2196F333] text-[#2196F3]',
    Retired: 'bg-[#9E9E9E33] text-[#616161]',
}
