import RegisterPage from '../../../Common/demoDomain/RegisterPage'
import { MAINT_REQUEST_KEY } from '../maintenanceOpsData'

/** Department requests stored in maint-requests. Empty seed so API mode never uploads sample rows. */
const RequestsApprovalsList = () => (
    <RegisterPage
        title="Maintenance requests"
        description="Saved to the campus maint-requests collection. A failed save stays on this form and does not count as submitted."
        storageKey={MAINT_REQUEST_KEY}
        seed={[]}
        idPrefix="MRQ-2026-"
        statusKey="status"
        columns={[
            { key: 'id', label: 'Request' },
            { key: 'requestType', label: 'Type' },
            { key: 'item', label: 'Item' },
            { key: 'quantity', label: 'Qty' },
            { key: 'status', label: 'Status' },
            { key: 'requestedBy', label: 'Requested by' },
        ]}
        fields={[
            { key: 'requestType', label: 'Request type', type: 'select', options: ['Store Issue', 'Repair', 'Purchase', 'Other'], required: true },
            { key: 'item', label: 'Item', required: true },
            { key: 'quantity', label: 'Quantity', type: 'number', required: true },
            { key: 'requestedBy', label: 'Requested by' },
            { key: 'department', label: 'Department' },
            { key: 'approver', label: 'Approver' },
            { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Submitted', 'Approved', 'Rejected'] },
            { key: 'remarks', label: 'Remarks', type: 'textarea' },
        ]}
    />
)

export default RequestsApprovalsList
