import {
    getHomeFunItems,
    getRecordAssessmentType,
    formatTotalSubmissions,
    hydrateHomeFunFromApi,
    HOME_FUN_UPDATED_EVENT,
} from '../../Teacher/StudentDeliverables/HomeFun/homeFunData'
import {
    getStoredSubmissions,
    hydrateHomeFunSubmissionsFromApi,
} from '../../Student/StudentDeliverables/studentHomeFunSubmissions'

export { HOME_FUN_UPDATED_EVENT, formatTotalSubmissions }

export const homeworkTitleOf = (item) => item?.assignmentTitle || item?.title || '—'
export const teacherNameOf = (item) => item?.teacherName || item?.createdBy || '—'
export const classSectionOf = (item) => {
    const className = item?.className || '—'
    return item?.section ? `${className} · ${item.section}` : className
}

export const hydrateDirectorLmsFromApi = async () => {
    await Promise.all([
        hydrateHomeFunFromApi(),
        hydrateHomeFunSubmissionsFromApi(),
    ])
    return {
        assignments: getHomeFunItems(),
        submissions: getStoredSubmissions(),
    }
}

export const studentHomeworkRows = (assignments, submissions) => {
    const byAssignment = new Map()
    for (const row of submissions || []) {
        const key = String(row.assignmentId || '')
        if (!key) continue
        const list = byAssignment.get(key) || []
        list.push(row)
        byAssignment.set(key, list)
    }
    const rows = []
    for (const assignment of assignments || []) {
        const assignmentId = String(assignment.assignmentId || assignment.id || '')
        const uploaded = byAssignment.get(assignmentId) || []
        if (uploaded.length === 0) {
            rows.push({
                id: `${assignmentId}-pending`,
                assignmentId,
                studentId: '—',
                studentName: '—',
                className: assignment.className || '—',
                section: assignment.section || '—',
                subject: assignment.subject || '—',
                homeworkTitle: homeworkTitleOf(assignment),
                teacherName: teacherNameOf(assignment),
                givenDate: assignment.assignedDate || assignment.createdAt || '—',
                uploadedDate: '—',
                fileName: '',
            })
            continue
        }
        for (const submission of uploaded) {
            rows.push({
                id: submission.id || `${assignmentId}-${submission.studentId}`,
                assignmentId,
                studentId: submission.studentId || '—',
                studentName: submission.studentName || submission.studentId || '—',
                className: submission.className || assignment.className || '—',
                section: submission.section || assignment.section || '—',
                subject: assignment.subject || '—',
                homeworkTitle: homeworkTitleOf(assignment),
                teacherName: teacherNameOf(assignment),
                givenDate: assignment.assignedDate || assignment.createdAt || '—',
                uploadedDate: submission.submittedAt || '—',
                fileName: submission.fileName || '',
            })
        }
    }
    return rows
}

export const teacherHomeworkRows = (assignments, submissions) => {
    const counts = new Map()
    const reviewed = new Map()
    for (const row of submissions || []) {
        const key = String(row.assignmentId || '')
        if (!key) continue
        counts.set(key, (counts.get(key) || 0) + 1)
        if (String(row.reviewStatus || '') === 'Reviewed') {
            reviewed.set(key, row.submittedAt || row.reviewNote || 'Reviewed')
        }
    }
    return (assignments || []).map((assignment) => {
        const assignmentId = String(assignment.assignmentId || assignment.id || '')
        return {
            id: assignmentId,
            assignmentId,
            teacherId: assignment.createdBy || '—',
            teacherName: teacherNameOf(assignment),
            taskType: getRecordAssessmentType(assignment),
            className: assignment.className || '—',
            section: assignment.section || '—',
            subject: assignment.subject || '—',
            homeworkName: homeworkTitleOf(assignment),
            assignedDate: assignment.assignedDate || assignment.createdAt || '—',
            dueDate: assignment.dueDate || '—',
            reviewedDate: reviewed.get(assignmentId) || '—',
            remarks: assignment.assignmentDescription || assignment.status || '—',
            submissions: `${counts.get(assignmentId) || 0}`,
            totalLabel: formatTotalSubmissions(assignment),
        }
    })
}
