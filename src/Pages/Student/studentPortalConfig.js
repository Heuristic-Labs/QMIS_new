/** Blank placeholder until /students/me (or enrolled roster) loads — never invent a demo identity. */
export const DEFAULT_STUDENT_PROFILE = {
    id: '',
    name: '',
    className: '',
    section: '',
    classSection: '',
    rollNumber: '',
    admissionNumber: '',
}

/** Server class names already read "Grade 10", and an unplaced student has no section yet ("—" or blank). */
export const formatGradeSection = (student) => {
    const grade = String(student.className || '').replace(/^grade\s+/i, '').trim()
    const section = String(student.section || '').trim()
    return section && section !== '—' ? `Grade ${grade} - ${section}` : `Grade ${grade}`
}

/** Server-loaded students carry placementStatus; show their admission number, not the database UUID. */
export const getStudentDisplayId = (student) =>
    (student?.placementStatus !== undefined ? student.admissionNumber : '') || student?.id || ''
