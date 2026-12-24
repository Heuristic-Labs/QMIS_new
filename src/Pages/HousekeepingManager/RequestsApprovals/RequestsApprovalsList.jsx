import OperationsRecordRegister from '../../../Common/operations/OperationsRecordRegister'
import { StatusBadge } from '../../../Common/ui'
import { useHydratedRows } from '../../../services/useHydratedRows'
import { usesCampusApiForKey } from '../../../services/campusJsonStore'
import { getRequests, hydrateRequestsFromApi, REQUEST_TYPE_OPTIONS, REQUESTS_STORAGE_KEY } from './requestsData'

const columns = [
    { key: 'requestId', label: 'Request', required: true },
    {
        key: 'title',
        label: 'Requirement',
        required: true,
        render: (request) => <div><p className='font-semibold text-[var(--erp-ink)]'>{request.title}</p><p className='mt-0.5 text-xs text-[var(--erp-muted)]'>{request.requestType} · {request.budgetCategory}</p></div>,
    },
    { key: 'amount', label: 'Amount', required: true },
    { key: 'vendor', label: 'Proposed vendor' },
    { key: 'priority', label: 'Priority', required: true, render: (request) => <StatusBadge status={request.priority} /> },
    { key: 'submittedDate', label: 'Submitted' },
    { key: 'currentStage', label: 'Current owner', required: true, render: (request) => <StatusBadge status={request.currentStage} /> },
    { key: 'status', label: 'Decision', required: true, render: (request) => <StatusBadge status={request.status} /> },
]

const RequestsApprovalsList = () => {
    const rows = useHydratedRows(getRequests, hydrateRequestsFromApi)
    return (
    <OperationsRecordRegister
        rows={rows}
        columns={columns}
        rowKey='requestId'
        title='Housekeeping requests and approvals'
        description='Track replenishment and equipment requests through JD Operations and Finance while keeping workflow owner separate from final decision.'
        caption='Housekeeping approval request register'
        searchPlaceholder='Search request, title, vendor or budget category…'
        integrationTitle={usesCampusApiForKey(REQUESTS_STORAGE_KEY) ? 'Housekeeping requests loaded from the server' : 'Housekeeping approval workflow not connected'}
        integrationDescription='Requests persist on the campus ops collection. Joint Director decisions continue through the existing department-request workflow.'
        primaryFilter={{ key: 'requestType', label: 'Request type', options: REQUEST_TYPE_OPTIONS }}
        secondaryFilter={{ key: 'status', label: 'Decision status' }}
        createPath='/housekeeping-manager/requests-approvals/add-request'
        createLabel='Add request'
        viewPath={(request) => `/housekeeping-manager/requests-approvals/view-request/${request.requestId}`}
    />
    )
}

export default RequestsApprovalsList
