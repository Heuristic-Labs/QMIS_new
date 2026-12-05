import React, { useMemo } from 'react'
import { NavLink } from 'react-router-dom'
import { Users } from 'lucide-react'
import StudentsList from '../StudentsList/StudentsList'
import { useTeacherAssignments } from '../../../Common/Teacher/useTeacherAssignments'

/**
 * Class-teacher roster (read-only). Placement / section assignment is Principal or Coordinator.
 * This page is the teacher's view of students in their allocated class(es).
 */
const TeacherClassRoster = () => {
    const assignments = useTeacherAssignments()
    const classTeacherRows = useMemo(
        () => (assignments.assignments || []).filter((row) => row.isClassTeacher),
        [assignments.assignments],
    )
    const subjectOnly = assignments.ready && assignments.assignments.length > 0 && classTeacherRows.length === 0

    return (
        <section className='space-y-4'>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex flex-wrap items-start justify-between gap-3'>
                    <div>
                        <h2 className='text-xl font-semibold text-[#0C1E5B] flex items-center gap-2'>
                            <Users size={22} /> My class students
                        </h2>
                        <p className='text-sm text-[#667085] mt-1'>
                            Students in the class/section where you are class teacher. Section placement is done by Principal or Coordinator.
                        </p>
                        {assignments.ready && classTeacherRows.length > 0 && (
                            <p className='text-xs text-[#515DEF] mt-2 font-medium'>
                                Class teacher for:{' '}
                                {classTeacherRows
                                    .map((row) => (row.section ? `${row.className}-${row.section}` : row.className))
                                    .join(', ')}
                            </p>
                        )}
                        {assignments.ready && !assignments.assignments.length && (
                            <p className='text-sm text-amber-700 mt-2'>
                                {assignments.emptyReason || 'No classes assigned yet.'}
                            </p>
                        )}
                        {subjectOnly && (
                            <p className='text-sm text-slate-600 mt-2'>
                                You are allocated as a subject teacher. Open{' '}
                                <NavLink to='/teacher/user-management/students-list' className='text-[#515DEF] font-semibold underline'>
                                    Students List
                                </NavLink>{' '}
                                to see students in your teaching sections.
                            </p>
                        )}
                    </div>
                    <NavLink
                        to='/teacher/user-management/students-list'
                        className='inline-flex min-h-10 items-center rounded-lg border border-[#515DEF] px-4 text-sm font-semibold text-[#515DEF]'
                    >
                        Open full students list
                    </NavLink>
                </div>
            </div>
            <StudentsList />
        </section>
    )
}

export default TeacherClassRoster
