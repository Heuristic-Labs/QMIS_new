import StudentLeaveWorkspace from '../../../../Common/LeaveRequest/StudentLeaveWorkspace'

const StudentLeaveRequest = () => (
    <StudentLeaveWorkspace
        canReview
        staffApplicant
        title='Student Leave Request List'
        description='Review student leave applications stored on the campus server.'
    />
)

export default StudentLeaveRequest
