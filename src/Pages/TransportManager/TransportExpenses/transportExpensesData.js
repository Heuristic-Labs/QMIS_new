import { getTransportRows, hydrateTransportRows, saveTransportRows, nextPrefixedId } from '../transportCampus.js'
import { getVehicleOptions } from '../VehicleManagement/vehicleManagementData.js'

export const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque']

export const VEHICLE_OPTIONS = []

export function getExpenseVehicleOptions() {
    return getVehicleOptions().map((vehicle) => ({
        id: vehicle.id,
        label: vehicle.vehicleNumber,
        driverName: vehicle.driverName,
    }))
}

export const FUEL_STATIONS = [
    'Indian Oil — Anna Nagar',
    'HP Petrol Pump — Velachery',
    'Bharat Petroleum — Guindy',
    'Reliance Fuel Station — Tambaram',
    'Shell — Adyar',
]

export const SERVICE_TYPES = [
    'Periodic Maintenance',
    'Oil Change',
    'Tyre Replacement',
    'Brake Inspection',
    'Engine Overhaul',
    'AC Service',
    'Battery Replacement',
]

export { getServiceCenters as getExpenseServiceCenters } from '../VehicleMaintenance/serviceCentersData.js'

export const SERVICE_CENTERS = [
    'Chennai Automotive Service — Velachery',
    'TN Transport Works — Guindy',
    'Royal Motors Service — Adyar',
    'City Fleet Care — Tambaram',
    'Metro Vehicle Solutions — Porur',
]

export const OTHER_EXPENSE_TYPES = [
    'Toll',
    'Parking',
    'Permit Renewal',
    'Cleaning',
    'Misc Repair',
    'Insurance Premium',
    'Accessories',
]

const fuelRows = (rows) => rows.filter((item) => String(item.id ?? '').startsWith('FE-'))
const serviceRows = (rows) => rows.filter((item) => String(item.id ?? '').startsWith('SE-'))
const otherRows = (rows) => rows.filter((item) => String(item.id ?? '').startsWith('OE-'))

export const TRANSPORT_EXPENSES_STORAGE_KEY = 'schoolerp-transport-expenses-v1'

export function getTransportExpenses() {
    return getTransportRows(TRANSPORT_EXPENSES_STORAGE_KEY, [])
}

export function getFuelExpenses() {
    return fuelRows(getTransportExpenses())
}

export function getServiceExpenses() {
    return serviceRows(getTransportExpenses())
}

export function getOtherExpenses() {
    return otherRows(getTransportExpenses())
}

export function saveTransportExpenses(rows) {
    return saveTransportRows(TRANSPORT_EXPENSES_STORAGE_KEY, rows)
}

export function hydrateTransportExpensesFromApi() {
    return hydrateTransportRows(TRANSPORT_EXPENSES_STORAGE_KEY)
}

export async function upsertTransportExpense(expense, prefix = 'FE-') {
    const rows = getTransportExpenses()
    const nextId = expense.id || nextPrefixedId(rows.filter((row) => String(row.id ?? '').startsWith(prefix)), prefix)
    const record = {
        ...expense,
        id: nextId,
        expenseId: expense.expenseId || nextId,
    }
    const idx = rows.findIndex((row) => row.id === nextId)
    const next = idx >= 0 ? rows.map((row, i) => (i === idx ? record : row)) : [...rows, record]
    const result = await saveTransportExpenses(next)
    return { ...result, record }
}

export async function deleteTransportExpense(id) {
    const rows = getTransportExpenses()
    const next = rows.filter((row) => row.id !== id)
    if (next.length === rows.length) {
        return { success: false, message: 'Expense not found.' }
    }
    return saveTransportExpenses(next)
}

export const getFuelExpenseById = (id) => getFuelExpenses().find((item) => item.id === id) ?? null
export const getServiceExpenseById = (id) => getServiceExpenses().find((item) => item.id === id) ?? null
export const getOtherExpenseById = (id) => getOtherExpenses().find((item) => item.id === id) ?? null
export const FUEL_EXPENSES = []
export const SERVICE_EXPENSES = []
export const OTHER_EXPENSES = []
