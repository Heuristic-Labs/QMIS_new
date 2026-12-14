import { useAuth } from '../../../context/AuthContext'
import LessonPlanEntryForm from '../../../Common/LessonPlanApproval/Components/LessonPlanEntryForm'
import { TEACHER_ROLE } from '../../../Common/LessonPlanApproval/lessonPlanApprovalData'

const AddLessonPlan = () => {
    const { name, email } = useAuth()
    const submitterName = name || email || 'Teacher'
    return (
        <LessonPlanEntryForm
            submitterName={submitterName}
            submitterRole={TEACHER_ROLE}
            successPath='/teacher/lesson-plan-approval'
        />
    )
}

export default AddLessonPlan
