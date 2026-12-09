import { getClasses, getSubjects } from '../../../Common/RBAC/academicsCatalogData'
import { liveArray } from '../../../Common/RBAC/liveArray'
import { getAccessToken, isApiAuthEnabled } from '../../../services/apiClient'
import { getTeacherNames } from '../../Principal/TeacherAllocation/teacherAllocationData'

const STORAGE_KEY = 'schoolerp-admin-exam-details-v1'

const DEMO_CLASS_OPTIONS = []
const DEMO_SUBJECT_OPTIONS = []
const DEMO_INVIGILATOR_OPTIONS = []
const apiCatalogMode = () => isApiAuthEnabled() && Boolean(getAccessToken())

// Classes, subjects and invigilators come from the school's own masters and HR directory once signed in;
// the fixed lists are only for the browser-only demo.
const fromServerOr = (rows, _demo) => (rows.length ? rows : [])
export const CLASS_OPTIONS = liveArray(() => fromServerOr(getClasses(), DEMO_CLASS_OPTIONS))
export const SUBJECT_OPTIONS = liveArray(() => fromServerOr(getSubjects(), DEMO_SUBJECT_OPTIONS))

export const ROOM_OPTIONS = [
    'Room 101',
    'Room 102',
    'Room 103',
    'Room 201',
    'Room 202',
    'Science Lab 1',
    'Computer Lab 2',
    'Auditorium Hall A',
]

export const INVIGILATOR_OPTIONS = liveArray(() => fromServerOr(getTeacherNames(), DEMO_INVIGILATOR_OPTIONS))

export const DEFAULT_EXAM_DETAILS = []

export const getStoredExamDetails = () => {
    // Fail-closed: never inject DEFAULT_EXAM_DETAILS. Live list uses /api/v1/exams.
    if (apiCatalogMode()) return []
    try {
        if (typeof localStorage !== 'undefined') {
            const raw = localStorage.getItem(STORAGE_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed)) return parsed
            }
        }
    } catch {
        /* ignore */
    }
    return []
}

export const saveStoredExamDetails = (records) => {
    if (apiCatalogMode()) return
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
            window.dispatchEvent(new Event('schoolerp-exam-details-sync'))
        }
    } catch {
        /* ignore */
    }
}

export const addExamDetail = (data) => {
    const records = getStoredExamDetails()
    const newRecord = {
        id: `EXD-${Date.now().toString().slice(-4)}`,
        examName: data.examName || 'Assessment',
        className: data.className || 'Class 10',
        section: data.section || 'A',
        subject: data.subject || 'Mathematics',
        examDate: data.examDate || new Date().toLocaleDateString('en-GB').replace(/\//g, '-'),
        startTime: data.startTime || '09:00 AM',
        endTime: data.endTime || '12:00 PM',
        room: data.room || 'Room 101',
        invigilator: data.invigilator || 'Staff Member',
    }
    const updated = [newRecord, ...records]
    saveStoredExamDetails(updated)
    return newRecord
}

export const deleteExamDetail = (id) => {
    const records = getStoredExamDetails()
    const updated = records.filter((r) => r.id !== id)
    saveStoredExamDetails(updated)
    return updated
}

