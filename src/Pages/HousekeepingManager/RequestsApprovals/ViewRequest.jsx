import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import OperationsRequestDetail from '../../../Common/operations/OperationsRequestDetail'
import { getRequestById, hydrateRequestsFromApi, WORKFLOW_STAGES } from './requestsData'

const ViewRequest = () => {
    const { id } = useParams()
    const [request, setRequest] = useState(() => getRequestById(id))

    useEffect(() => {
        hydrateRequestsFromApi()
            .catch(() => false)
            .finally(() => setRequest(getRequestById(id)))
    }, [id])

    return (
        <OperationsRequestDetail
            request={request}
            backPath='/housekeeping-manager/requests-approvals'
            workflowStages={WORKFLOW_STAGES}
        />
    )
}

export default ViewRequest
