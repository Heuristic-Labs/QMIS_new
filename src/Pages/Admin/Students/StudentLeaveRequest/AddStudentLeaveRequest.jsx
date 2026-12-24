import StudentLeaveWorkspace from '../../../../Common/LeaveRequest/StudentLeaveWorkspace'

const AddStudentLeaveRequest = () => (
    <StudentLeaveWorkspace
        mode='apply'
        canApply
        canReview
        staffApplicant
        title='Add Student Leave Request'
        description='Record a student leave application on behalf of the student. Staff leave is unchanged.'
    />
)

export default AddStudentLeaveRequest
