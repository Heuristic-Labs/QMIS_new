/**
 * Legacy Question Banks module — persists through the live sample-questions academics collection.
 * UI entry points redirect to /student-deliverables/sample-questions; this store keeps older forms working.
 */
import { CLASSES, SECTIONS, SUBJECTS } from '../../AssignedClass/assignedClassData'
import { EXAM_TYPES } from '../../../../Common/demoDomain/examTypes'
import {
    addSampleQuestion,
    getSampleQuestionById,
    getSampleQuestions,
    hydrateSampleQuestionsFromApi,
    saveSampleQuestions,
    SAMPLE_QUESTIONS_UPDATED_EVENT,
} from '../../StudentDeliverables/SampleQuestions/sampleQuestionsData'

export { EXAM_TYPES, CLASSES, SECTIONS, SUBJECTS }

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

export const QUESTION_BANKS_UPDATED_EVENT = SAMPLE_QUESTIONS_UPDATED_EVENT

export const formatDate = (date) => {
    if (!date) return ''
    const d = date instanceof Date ? date : new Date(date)
    if (Number.isNaN(d.getTime())) return typeof date === 'string' ? date : ''
    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const year = d.getFullYear()
    return `${day}-${month}-${year}`
}

const toQuestionBank = (row) => {
    if (!row) return null
    const id = String(row.id || row.entryId || '').trim()
    const className = String(row.className || '').trim()
    const section = String(row.section || '').trim()
    return {
        id,
        documentId: String(row.entryId || id).trim() || id,
        subject: String(row.subject || '').trim(),
        className,
        section,
        classSection: className && section ? `${className} - ${section}` : className || section,
        examType: String(row.examType || '').trim(),
        paperTitle: String(row.title || row.paperTitle || '').trim(),
        fileName: String(row.fileName || '—').trim() || '—',
        fileType: String(row.fileType || 'pdf').trim() || 'pdf',
        fileId: row.fileId || null,
        description: String(row.description || '').trim(),
        uploadDate: String(row.createdAt || row.uploadDate || '').trim(),
        createdBy: String(row.createdBy || '').trim(),
    }
}

export const hydrateQuestionBanksFromApi = hydrateSampleQuestionsFromApi

export const getQuestionBanks = () => getSampleQuestions().map(toQuestionBank).filter(Boolean)

export const saveQuestionBanks = async (records) => {
    const mapped = (Array.isArray(records) ? records : []).map((row) => ({
        id: row.id || row.documentId,
        entryId: row.documentId || row.id,
        subject: row.subject,
        className: row.className,
        section: row.section,
        title: row.paperTitle || row.title || '',
        description: row.description || '',
        fileName: row.fileName || '—',
        fileType: row.fileType || 'pdf',
        fileId: row.fileId || null,
        examType: row.examType || '',
        createdBy: row.createdBy || '',
        createdAt: row.uploadDate || row.createdAt || new Date().toISOString(),
    }))
    await saveSampleQuestions(mapped)
}

export const getQuestionBankById = (id) => {
    const row = getSampleQuestionById(id)
    return toQuestionBank(row)
}

export const addQuestionBank = async (payload, meta = {}) => {
    const created = await addSampleQuestion(
        {
            subject: payload.subject,
            className: payload.className,
            section: payload.section,
            title: payload.paperTitle || payload.title || '',
            description: payload.description || '',
            fileName: payload.fileName || '—',
            examType: payload.examType || '',
            pendingFiles: payload.pendingFiles,
        },
        meta,
    )
    return toQuestionBank(created)
}
