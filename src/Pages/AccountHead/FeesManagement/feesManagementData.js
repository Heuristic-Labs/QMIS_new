import { getClasses } from '../../../Common/RBAC/academicsCatalogData.js'
import { liveArray } from '../../../Common/RBAC/liveArray.js'
import { DEFAULT_ACADEMIC_YEAR } from '../financeDomain/financeConstants.js'

export const FEE_TABS = [
    { id: 'fee-structure', label: 'Fee Structure' },
    { id: 'fee-collection', label: 'Fee Collection' },
    { id: 'admission-clearances', label: 'Admission Fee Clearances' },
    { id: 'concessions-waivers', label: 'Concessions & Waivers' },
    { id: 'defaulters', label: 'Defaulters' },
    { id: 'receipt-management', label: 'Receipt Management' },
    { id: 'activity-fees', label: 'Activity Fees' },
    { id: 'refunds-adjustments', label: 'Refunds & Adjustments' },
]

export const TERMS = ['All Terms', 'T1 (Summer)', 'T2 (Winter)', 'T3 (Annual)']

const campusGrades = () => {
    const fromCatalog = getClasses()
    return fromCatalog.length ? fromCatalog : []
}

export const GRADES = liveArray(() => ['All Grades', ...campusGrades()])

export const MODAL_GRADES = liveArray(campusGrades)

export const MODAL_TERMS = ['T1 (Summer)', 'T2 (Winter)', 'T3 (Annual)']

export const DEFAULT_FEE_FORM = {
    grade: '',
    academicYear: DEFAULT_ACADEMIC_YEAR,
    term: '',
    tuitionFee: '3500',
    examFee: '500',
    labFee: '400',
    activityFee: '300',
    miscellaneousFee: '300',
}

export const FEE_CATEGORY_OPTIONS = [
    { id: 'tuition', label: 'Tuition', selected: true },
    { id: 'exam', label: 'Exam', selected: true },
    { id: 'lab', label: 'Lab', selected: true },
    { id: 'development', label: 'Development', selected: true },
    { id: 'miscellaneous', label: 'Miscellaneous', selected: true },
    { id: 'transport', label: 'Transport', selected: false },
    { id: 'library', label: 'Library', selected: false },
]

export const DEFAULT_CONFIGURE_FORM = {
    numberOfGrades: '12',
    numberOfTerms: '3',
    categories: FEE_CATEGORY_OPTIONS,
    newCategory: '',
}

export const QUICK_STATS = {}

export const FEE_STRUCTURES = []

export const feeStructureStatusBadgeColor = {
    ACTIVE: 'bg-[#4CAF5033] text-[#4CAF50]',
    DRAFT: 'bg-[#66708533] text-[#667085]',
    INACTIVE: 'bg-[#66708533] text-[#667085]',
}

export const FEE_COLLECTION_SUMMARY = []

export const COLLECTION_BY_CLASS = []

export const PAYMENT_METHODS = []

export const FEE_TRANSACTIONS = []

export const FEE_COLLECTION_STATUSES = ['All Statuses', 'PAID', 'PARTIAL', 'OVERDUE', 'PENDING']

export const COLLECT_FEE_HEADS = ['Academics', 'Hostel', 'Transport']

export const COLLECT_FEE_MODES = ['UPI', 'Cash', 'Cheque/DD', 'Bank Transfer', 'Card']

export const COLLECT_FEE_PAID_STATUSES = ['PAID', 'PARTIAL', 'PENDING', 'OVERDUE']

export const DEFAULT_COLLECT_FEE_FORM = {
    name: '',
    email: '',
    rollNumber: '',
    class: '',
    term: '',
    fees: '',
    amount: '',
    modeOfPayment: '',
    paidStatus: 'PAID',
}

export const feeCollectionStatusBadgeColor = {
    PAID: 'bg-[#4CAF5033] text-[#4CAF50]',
    PARTIAL: 'bg-[#2196F333] text-[#2196F3]',
    OVERDUE: 'bg-[#FF572233] text-[#FF5722]',
    PENDING: 'bg-[#FF980033] text-[#FF9800]',
}

export const CONCESSIONS_SUMMARY = []

export const MONTHLY_CONCESSION_TREND = { labels: [], currentYear: [], previousYear: [] }

export const CONCESSION_DISTRIBUTION = []

export const CONCESSION_TYPES = ['All Types', 'Merit Scholarship', 'Sibling Discount', 'Special Waiver']

export const CONCESSIONS_REGISTER = []

export const concessionStatusBadgeColor = {
    Approved: 'bg-[#4CAF5033] text-[#4CAF50]',
    Pending: 'bg-[#FF572233] text-[#FF5722]',
    Expired: 'bg-[#66708533] text-[#667085]',
    Revoked: 'bg-[#FF572233] text-[#FF5722]',
}

export const concessionDedBadgeColor = {
    success: 'bg-[#4CAF5033] text-[#4CAF50]',
    info: 'bg-[#515DEF33] text-[#515DEF]',
    muted: 'bg-[#B4C4FF33] text-[#515DEF]',
    danger: 'bg-[#FF572233] text-[#FF5722]',
}

export const DEFAULTERS_SUMMARY = []

export const OUTSTANDING_BY_GRADE = []

export const OVERDUE_AGING = []

export const RECOVERY_TREND = { labels: [], recovered: [], outstanding: [] }

export const DEFAULTER_CLASSES = ['Class: All', 'Grade 12', 'Grade 11', 'Grade 10', 'Grade 9', 'Grade 8']
export const OVERDUE_RANGES = ['Overdue Range', '0-7 Days', '8-15 Days', '16-30 Days', '30+ Days']
export const SEVERITY_FILTERS = ['Severity', 'Critical', 'High', 'Moderate']

export const DEFAULTERS_REGISTER = []

export const defaulterSeverityBadgeColor = {
    CRITICAL: 'bg-[#FF572233] text-[#FF5722]',
    HIGH: 'bg-[#FF980033] text-[#FF9800]',
    MODERATE: 'bg-[#2196F333] text-[#2196F3]',
}

export const defaulterStatusBadgeColor = {
    'REMINDER SENT': 'bg-[#515DEF33] text-[#515DEF]',
    'FOLLOW-UP PENDING': 'bg-[#66708533] text-[#667085]',
    'PARTIAL PAYMENT': 'bg-[#4CAF5033] text-[#4CAF50]',
}

export const RECEIPT_SUMMARY = []

export const RECEIPT_GENERATION_TREND = { labels: [], values: [] }

export const RECEIPT_PAYMENT_MODES = []

export const RECEIPT_CLASSES = ['All Classes', 'Grade 12', 'Grade 11', 'Grade 10', 'Grade 9', 'Grade 8']
export const RECEIPT_DATE_RANGES = ['Date Range', 'Today', 'This Week', 'This Month', 'This Term']
export const RECEIPT_PAYMENT_FILTERS = ['Payment Mode', 'UPI', 'Bank', 'Cash', 'Card']

export const RECEIPTS_REGISTER = []

export const REPRINT_REQUESTS = []

export const RECEIPT_ACTIVITY_LOG = []

export const receiptStatusBadgeColor = {
    ACTIVE: 'bg-[#4CAF5033] text-[#4CAF50]',
    REPRINTED: 'bg-[#515DEF33] text-[#515DEF]',
    CANCELLED: 'bg-[#FF572233] text-[#FF5722]',
    Generated: 'bg-[#4CAF5033] text-[#4CAF50]',
    Issued: 'bg-[#4CAF5033] text-[#4CAF50]',
    'Pending clearance': 'bg-[#FF980033] text-[#FF9800]',
}

export const reprintStatusBadgeColor = {
    PENDING: 'bg-[#FF980033] text-[#FF9800]',
    APPROVED: 'bg-[#4CAF5033] text-[#4CAF50]',
}
