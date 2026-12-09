import { DEFAULT_ACADEMIC_YEAR } from './financeConstants'

/** Structural year labels for filters / forms — not invented ledger rows. */
export const FINANCE_ACADEMIC_YEARS = ['2026-2027', '2025-2026', '2024-2025']

/** Empty until Finance API / Define Fee Structure supplies masters. */
export const FEE_CATEGORIES = []
export const BANK_ACCOUNTS = []
export const POS_TERMINALS = []
export const FINE_RULES = []
export const FEE_STRUCTURES = []
export const FINANCE_STUDENTS = []
export const FEE_INSTALLMENTS = []
export const FEE_CONCESSIONS = []
export const SEED_RECEIPTS = []
export const SEED_CHEQUES = []

export const PREVIOUS_YEAR_FEE_STATS = {
    academicYear: '2025-2026',
    totalDemand: 0,
    totalConcession: 0,
    netDemand: 0,
    collected: 0,
    outstanding: 0,
    fineCollected: 0,
    defaulters: 0,
}

export const CURRENT_YEAR_FEE_STATS = {
    academicYear: DEFAULT_ACADEMIC_YEAR,
    totalDemand: 0,
    totalConcession: 0,
    netDemand: 0,
    collected: 0,
    outstanding: 0,
    fineCollected: 0,
    defaulters: 0,
}

export const getCategoryName = (categoryId) =>
    FEE_CATEGORIES.find((item) => item.id === categoryId)?.name ?? categoryId

export const getFineRuleForCategory = (fineRules, categoryId) =>
    (fineRules || FINE_RULES).find((item) => item.feeCategoryId === categoryId && item.active) ?? null
