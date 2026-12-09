import CampusApprovalsInbox from '../../../Common/Approvals/CampusApprovalsInbox'

const RequestApprovals = () => (
    <CampusApprovalsInbox
        viewBasePath='/joint-director-assistant/request-approvals/view-request'
        emptyLabel='No approval requests waiting for Joint Director Assistant.'
        description='Live campus approvals inbox for Joint Director Assistant. Demo JD-REQ seed rows are not loaded.'
    />
)

export default RequestApprovals
