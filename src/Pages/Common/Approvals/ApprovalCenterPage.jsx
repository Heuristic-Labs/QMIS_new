import CampusApprovalsInbox from '../../../Common/approvals/CampusApprovalsInbox'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import { canUseApprovalsApi } from '../../../services/approvalsApi'

/**
 * Global Approval Center at /approvals — live inbox from GET /approvals/inbox.
 * Demo store/PO/leave cards were removed so decisions cannot be faked in the browser.
 */
const ApprovalCenterPage = () => {
    const api = canUseApprovalsApi()

    return (
        <section className='space-y-4'>
            <div>
                <h1 className='text-2xl font-semibold text-slate-900'>Approval Center</h1>
                <p className='mt-1 text-sm text-slate-500'>
                    Requests waiting on your role from the campus approval chain.
                </p>
            </div>
            <IntegrationNotice
                state={api ? 'connected' : 'demo'}
                title={api ? 'Connected to /approvals/inbox' : 'Approvals API is off'}
                description={api
                    ? 'Approve or reject here writes through POST /approvals/{id}/decide and stays after refresh.'
                    : 'Sign in with a campus session to load live approvals for this role.'}
            />
            <CampusApprovalsInbox
                viewBasePath='/approvals/view'
                emptyLabel='No approval requests waiting for your role.'
                description='Live inbox for the signed-in role (lesson plans, exams, marks, leave chain items, and other campus approvals on your level).'
            />
        </section>
    )
}

export default ApprovalCenterPage
