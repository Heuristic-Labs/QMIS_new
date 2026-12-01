import OperationsRequestWorkspace from '../../../Common/operations/OperationsRequestWorkspace'
import { addRequest, AUTO_FILLED, BUDGET_CATEGORIES, PRIORITY_OPTIONS, REQUEST_TYPE_OPTIONS } from './requestsData'

const AddRequest = () => (
    <OperationsRequestWorkspace
        title='Create canteen request'
        description='Prepare stock, equipment, vendor-bill or maintenance requests for operations review.'
        backPath='/canteen-manager/requests-approvals'
        requestTypes={REQUEST_TYPE_OPTIONS}
        priorityOptions={PRIORITY_OPTIONS}
        budgetCategories={BUDGET_CATEGORIES}
        requester={AUTO_FILLED.requestedBy}
        department={AUTO_FILLED.department}
        sentTo={AUTO_FILLED.sentTo}
        workflow={['Canteen Manager', 'Operations Head', 'Finance review', 'Approved / Rejected']}
        showRequiredByDate
        storageKey='erp:canteen:request-draft'
        onSubmit={(request) => addRequest({
            requestTypeFull: request.requestType,
            title: request.title,
            description: request.description,
            priority: request.priority,
            estimatedAmount: String(request.estimatedAmount || ''),
            budgetCategory: request.budgetCategory,
            requiredByDate: request.requiredByDate,
        }, { requestedBy: AUTO_FILLED.requestedBy })}
    />
)

export default AddRequest
