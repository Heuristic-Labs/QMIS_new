import { useAuth } from '../../../context/AuthContext'
import LessonPlanEntryForm from '../../../Common/LessonPlanApproval/Components/LessonPlanEntryForm'
import { COORDINATOR_ROLE } from '../../../Common/LessonPlanApproval/lessonPlanApprovalData'

const AddLessonPlan = () => {
    const { name, email } = useAuth()
    const submitterName = name || email || 'Coordinator'
    return (
        <LessonPlanEntryForm
            submitterName={submitterName}
            submitterRole={COORDINATOR_ROLE}
            successPath='/coordinator/lesson-plan/submissions'
        />
    )
}

export default AddLessonPlan
