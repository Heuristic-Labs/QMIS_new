export const TRANSPORT_TABS = [
    { id: 'fleet-service', label: 'Fleet & Service' },
    { id: 'maintenance-damage', label: 'Maintenance & Damage' },
    { id: 'compliance', label: 'Compliance' },
    { id: 'fuel-expense-claims', label: 'Fuel & Expense Claims' },
    { id: 'staff-salaries', label: 'Staff Salaries' },
]

export const TRANSPORT_ACADEMIC_YEARS = ['2025–26', '2024–25', '2023–24']

export const FLEET_SUMMARY = []
export const FLEET_VEHICLES = []
export const MAINTENANCE_SUMMARY = []
export const MAINTENANCE_SPEND = []
export const DAMAGE_BREAKDOWN = []
export const MAINTENANCE_RECORDS = []
export const COMPLIANCE_SUMMARY = []
export const COMPLIANCE_DOCS = []
export const FUEL_SUMMARY = []
export const EXPENSE_CLAIMS = []
export const SALARY_SUMMARY = []
export const PAYROLL_STAFF = []

export const fleetStatusBadgeColor = {
    Active: 'bg-[#4CAF5033] text-[#4CAF50]',
    'In Service': 'bg-[#FF980033] text-[#FF9800]',
    Idle: 'bg-[#66708533] text-[#667085]',
}

export const maintenanceTypeBadgeColor = {
    Routine: 'bg-[#515DEF33] text-[#515DEF]',
    Damage: 'bg-[#FF572233] text-[#FF5722]',
    Interior: 'bg-[#66708533] text-[#667085]',
    Repair: 'bg-[#2196F333] text-[#2196F3]',
}

export const maintenanceStatusBadgeColor = {
    Completed: 'bg-[#4CAF5033] text-[#4CAF50]',
    'In Progress': 'bg-[#FF980033] text-[#FF9800]',
    'Pending Approval': 'bg-[#FF572233] text-[#FF5722]',
}

export const complianceStatusBadgeColor = {
    Valid: 'bg-[#4CAF5033] text-[#4CAF50]',
    'Expiring Soon': 'bg-[#FF980033] text-[#FF9800]',
    Expired: 'bg-[#FF572233] text-[#FF5722]',
}

export const claimTypeBadgeColor = {
    Fuel: 'bg-[#515DEF33] text-[#515DEF]',
    Service: 'bg-[#66708533] text-[#667085]',
    Toll: 'bg-[#FF980033] text-[#FF9800]',
    'Toll / Parking': 'bg-[#FF980033] text-[#FF9800]',
    Misc: 'bg-[#2196F333] text-[#2196F3]',
}

export const claimStatusBadgeColor = {
    Pending: 'bg-[#FF980033] text-[#FF9800]',
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Rejected: 'bg-[#FF572233] text-[#FF5722]',
}

export const payrollStatusBadgeColor = {
    Paid: 'bg-[#4CAF5033] text-[#4CAF50]',
    Pending: 'bg-[#FF980033] text-[#FF9800]',
}
