import { SUBMISSIONS_LIST } from '../../Teacher/StudentDeliverables/HomeFun/homeFunSubmissionsData'
import { CURRENT_STUDENT_ID } from './studentDeliverablesConfig'
import { uploadFileWithProgress } from '../../../services/filesApi'
import {
    canUseHomeFunSubmissionsApi,
    listHomeFunSubmissionsApi,
    submitHomeFunApi,
} from '../../../services/homeFunSubmissionsApi'

const STORAGE_KEY = 'student-home-fun-submissions'

let apiCache = []

const parseDueDate = (value) => {
    if (!value) return null
    const text = String(value)
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) return new Date(`${text.slice(0, 10)}T23:59:59`)
    const [day, month, year] = text.split('-').map(Number)
    if (!day || !month || !year) return null
    return new Date(year, month - 1, day, 23, 59, 59, 999)
}

const formatSubmittedAt = (value) => {
    const date = value ? new Date(value) : new Date()
    if (Number.isNaN(date.getTime())) return String(value || '')
    return date.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    })
}

const mapApiRow = (row) => ({
    id: row.id,
    studentId: row.studentId,
    studentName: row.studentName || '',
    className: row.className || '',
    section: row.section || '',
    assignmentId: row.assignmentId,
    assignmentTitle: row.assignmentTitle,
    submittedAt: formatSubmittedAt(row.submittedAt),
    isLate: Boolean(row.isLate),
    fileName: row.fileName || '',
    fileSize: row.fileSize || '',
    fileId: row.fileId || '',
    additionalNote: row.additionalNote || '',
    reviewStatus: row.reviewStatus || 'Pending',
    reviewNote: row.reviewNote || '',
    status: row.status,
})

export const hydrateHomeFunSubmissionsFromApi = async () => {
    if (!canUseHomeFunSubmissionsApi()) return apiCache
    const rows = await listHomeFunSubmissionsApi()
    apiCache = (Array.isArray(rows) ? rows : []).map(mapApiRow)
    return apiCache
}

export const getStoredSubmissions = () => {
    if (canUseHomeFunSubmissionsApi()) return apiCache
    try {
        const stored = localStorage.getItem(STORAGE_KEY)
        if (stored) return JSON.parse(stored)
    } catch {
        /* ignore */
    }
    return []
}

const saveStoredSubmissions = (items) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

const findInMockData = (assignmentId, assignmentTitle, studentId) => {
    const matched = SUBMISSIONS_LIST.find(
        (item) => item.assignmentId === assignmentId || item.assignmentTitle === assignmentTitle,
    )
    if (!matched) return null

    const submitted = matched.studentDetails.submitted.find((entry) => entry.id === studentId)
    if (!submitted) return null

    return {
        studentId,
        assignmentId: matched.assignmentId,
        assignmentTitle: matched.assignmentTitle,
        submittedAt: submitted.submittedAt,
        isLate: submitted.isLate ?? false,
        fileName: submitted.submission?.fileName ?? '',
        fileSize: submitted.submission?.fileSize ?? '',
        additionalNote: submitted.submission?.additionalNote ?? '',
    }
}

export const getStudentSubmission = (
    assignmentId,
    assignmentTitle,
    studentId = CURRENT_STUDENT_ID,
) => {
    const stored = getStoredSubmissions().find(
        (entry) => String(entry.assignmentId) === String(assignmentId) && String(entry.studentId) === String(studentId),
    )
    if (stored) return stored
    if (canUseHomeFunSubmissionsApi()) return null
    return findInMockData(assignmentId, assignmentTitle, studentId)
}

export const getStudentSubmissionStatus = (record, studentId = CURRENT_STUDENT_ID) => {
    const submission = getStudentSubmission(record.assignmentId, record.assignmentTitle, studentId)
    if (submission) return submission.isLate ? 'Late' : 'Submitted'
    return 'Pending'
}

export const saveStudentSubmission = async (
    { assignmentId, assignmentTitle, fileName, fileSize, additionalNote, dueDate, file },
    studentId = CURRENT_STUDENT_ID,
) => {
    if (canUseHomeFunSubmissionsApi()) {
        const saved = await submitHomeFunApi({
            studentId,
            assignmentId,
            assignmentTitle,
            fileName,
            fileSize,
            additionalNote,
            dueDate,
        })
        if (file && saved?.id) {
            const asset = await uploadFileWithProgress(file, {
                resourceType: 'home-fun-submission',
                resourceId: saved.id,
            })
            saved.fileId = asset?.id || saved.fileId
        }
        await hydrateHomeFunSubmissionsFromApi()
        return mapApiRow(saved)
    }

    const due = parseDueDate(dueDate)
    const isLate = due ? new Date() > due : false

    const submission = {
        studentId,
        assignmentId,
        assignmentTitle,
        submittedAt: formatSubmittedAt(),
        isLate,
        fileName,
        fileSize,
        additionalNote,
    }

    const list = getStoredSubmissions().filter(
        (entry) => !(entry.assignmentId === assignmentId && entry.studentId === studentId),
    )
    list.push(submission)
    saveStoredSubmissions(list)
    return submission
}
