import { useEffect, useState } from 'react'
import { TEACHER_ALLOCATIONS_UPDATED_EVENT, hydrateTeachersFromDirectory } from './teacherAllocationData'

/**
 * For pages whose dropdowns read the HR teacher roster (live arrays or getters): loads the roster once
 * if the page opened before it was hydrated, and re-renders when it changes.
 */
export const useTeacherRoster = () => {
    const [version, setVersion] = useState(0)
    useEffect(() => {
        const bump = () => setVersion((value) => value + 1)
        window.addEventListener(TEACHER_ALLOCATIONS_UPDATED_EVENT, bump)
        hydrateTeachersFromDirectory()
            .then(bump)
            .catch(() => {})
        return () => window.removeEventListener(TEACHER_ALLOCATIONS_UPDATED_EVENT, bump)
    }, [])
    return version
}
