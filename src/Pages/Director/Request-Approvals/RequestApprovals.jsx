import CampusApprovalsInbox from '../../../Common/approvals/CampusApprovalsInbox'

const RequestApprovals = () => (
    <CampusApprovalsInbox
        viewBasePath='/director/request-approvals/view-request'
        emptyLabel='No requests waiting for Director approval.'
        description='Live approval inbox for this Director role (store requests, calendars, and other campus items on your chain).'
    />
)

export default RequestApprovals
