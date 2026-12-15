import OperationsRequestWorkspace from '../../../Common/operations/OperationsRequestWorkspace'
import {
    addRequest,
    AUTO_FILLED,
    BUDGET_CATEGORIES,
    REQUEST_TYPE_OPTIONS,
} from './requestsData'

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical']

const AddRequest = () => (
    <OperationsRequestWorkspace
        title='Create IT support request'
        description='Raise hardware, software, license or AMC requests for operations review.'
        backPath='/it-support-manager/requests-approvals'
        requestTypes={REQUEST_TYPE_OPTIONS}
        priorityOptions={PRIORITY_OPTIONS}
        budgetCategories={BUDGET_CATEGORIES}
        requester={AUTO_FILLED.requestedBy}
        department={AUTO_FILLED.department}
        sentTo={AUTO_FILLED.sentTo}
        workflow={['Ops Assistant', 'JD', 'Finance', 'Approved / Rejected']}
        storageKey='erp:it-support:request-draft'
        onSubmit={(request) => addRequest({
            requestTypeFull: request.requestType,
            title: request.title,
            description: request.description,
            estimatedCost: String(request.estimatedAmount || ''),
            budgetCategory: request.budgetCategory,
            vendor: '',
            vendorContact: '',
            quotationName: '',
            supportingNames: [],
        }, { requestedBy: AUTO_FILLED.requestedBy })}
    />
)

export default AddRequest
