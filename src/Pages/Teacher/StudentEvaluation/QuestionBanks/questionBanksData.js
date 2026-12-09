import { CLASSES, SECTIONS, SUBJECTS } from '../../AssignedClass/assignedClassData'

import { EXAM_TYPES } from '../../../../Common/demoDomain/examTypes'

export { EXAM_TYPES }

export const COGNITIVE_LEVELS = [
    'Remembering / Knowledge (Level 1)',
    'Understanding / Comprehension (Level 2)',
    'Applying / Application (Level 3)',
    'Analyzing / Analysis (Level 4)',
    'Evaluating / Evaluation (Level 5)',
    'Creating / Synthesis (Level 6)',
]

export const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard', 'HOTS / Olympiad']

export const QUESTION_TYPES = [
    'Multiple Choice (MCQ)',
    'Short Answer (2-3 Marks)',
    'Long Answer (5 Marks)',
    'Case-based / Assertion-Reason',
    'Diagram / Chemical Equation',
]


const STORAGE_KEY = 'teacher-question-banks'

export const formatDate = (date) => {
    if (!date) return ''
    const d = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(d.getTime())) return typeof date === 'string' ? date : ''
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}-${month}-${year}`
}

const DEFAULT_QUESTION_BANKS = []

let apiMemoryBanks = null

export const saveQuestionBanks = (records) => {
    apiMemoryBanks = Array.isArray(records) ? records : []
    try {
        localStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
}

/** Empty until saved or wired to a campus collection. Never seeds DEFAULT_QUESTION_BANKS. */
export const getQuestionBanks = () => {
    if (Array.isArray(apiMemoryBanks)) return apiMemoryBanks.map((row) => ({ ...row }))
    try {
        localStorage.removeItem(STORAGE_KEY)
    } catch {
        /* ignore */
    }
    apiMemoryBanks = []
    return []
}

export const getQuestionBankById = (id) =>
    getQuestionBanks().find((item) => item.id === id || item.documentId === id) ?? null

export const addQuestionBank = (payload) => {
    const list = getQuestionBanks()
    const maxId = list.reduce((max, item) => {
        const num = parseInt(String(item.documentId).replace('QB-', ''), 10)
        return Number.isNaN(num) ? max : Math.max(max, num)
    }, 1000)
    const documentId = `QB-${maxId + 1}`

    const record = {
        id: documentId,
        documentId,
        subject: payload.subject,
        className: payload.className,
        section: payload.section,
        classSection: `${payload.className} - ${payload.section}`,
        examType: payload.examType,
        paperTitle: payload.paperTitle,
        fileName: payload.fileName || '—',
        description: payload.description,
        uploadDate: payload.uploadDate,
    }

    const next = [...list, record]
    saveQuestionBanks(next)
    return record
}

export { CLASSES, SECTIONS, SUBJECTS }
