import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import { canUseEscalationsApi } from '../../services/escalationApi'
import ConfirmAction from '../ui/ConfirmAction'
import FeedbackState from '../ui/FeedbackState'
import FormField from '../ui/FormField'
import IntegrationNotice from '../ui/IntegrationNotice'
import PageHeader from '../ui/PageHeader'
import StatusBadge from '../ui/StatusBadge'
import Surface from '../ui/Surface'
import WorkflowContextBar from '../ui/WorkflowContextBar'
import WorkflowTimeline from '../ui/WorkflowTimeline'
import { buildWorkflowEvents, getWorkflowState } from '../ui/workflow'
import EscalationForm from './Components/EscalationForm'
import {
    ESCALATIONS_UPDATED_EVENT,
    formatDateTime,
    getEscalationById,
    getResolveByDate,
    hydrateEscalationFromApi,
    isReceivedEscalation,
    RECEIVED_RESOLUTION_STATUSES,
    RESOLUTION_SLA_HOURS,
    setEscalationStatusViaApi,
    updateEscalation,
} from './escalationData'
import { getRoleConfig } from './escalationRoleConfig'
import { formatEscalatedToDisplay } from './escalationUsersData'
import { useEscalationContext } from './useEscalationContext'

const Field = ({ label, value }) => (
    <div>
        <dt className='text-xs font-medium text-[var(--erp-muted)]'>{label}</dt>
        <dd className='mt-1 whitespace-pre-wrap break-words text-sm font-medium text-[var(--erp-ink)]'>{value || '—'}</dd>
    </div>
)

const ViewEscalationPage = ({ roleKey }) => {
    const navigate = useNavigate()
    const { id } = useParams()
    const location = useLocation()
    const pathnameRole = location.pathname.startsWith('/parent') ? 'parent' : (location.pathname.startsWith('/student') ? 'student' : null)
    const effectiveRoleKey = (roleKey === 'student' && pathnameRole) ? pathnameRole : (roleKey || pathnameRole || 'teacher')
    const roleConfig = getRoleConfig(effectiveRoleKey)
    const { currentUser } = useEscalationContext(effectiveRoleKey)
    const apiMode = canUseEscalationsApi()

    const [revision, setRevision] = useState(0)
    const [loadState, setLoadState] = useState({ id: '', status: 'idle' })
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        if (!apiMode || !id) return undefined
        let cancelled = false
        hydrateEscalationFromApi(id)
            .then((record) => {
                if (cancelled) return
                setLoadState({ id, status: record ? 'ready' : 'error' })
                setRevision((r) => r + 1)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, id])

    useEffect(() => {
        const refresh = () => setRevision((r) => r + 1)
        window.addEventListener(ESCALATIONS_UPDATED_EVENT, refresh)
        return () => window.removeEventListener(ESCALATIONS_UPDATED_EVENT, refresh)
    }, [])

    const escalation = useMemo(() => {
        void revision
        return getEscalationById(effectiveRoleKey, id)
    }, [id, revision, effectiveRoleKey])

    const [resolutionEdit, setResolutionEdit] = useState(() => {
        const current = getEscalationById(effectiveRoleKey, id)
        return { recordId: id, status: current?.status || '', remarks: current?.resolutionNote || current?.resolutionRemarks || '' }
    })
    const [confirmOpen, setConfirmOpen] = useState(false)
    const resolutionDraft = resolutionEdit.recordId === id && resolutionEdit.status
        ? resolutionEdit.status
        : (escalation?.status || '')
    const resolutionRemarks = resolutionEdit.recordId === id
        ? resolutionEdit.remarks
        : (escalation?.resolutionNote || escalation?.resolutionRemarks || '')

    const isReceived = useMemo(
        () => (escalation ? isReceivedEscalation(escalation, effectiveRoleKey, currentUser) : false),
        [escalation, effectiveRoleKey, currentUser],
    )

    const resolveByDate = useMemo(
        () => (escalation ? getResolveByDate(escalation) : null),
        [escalation],
    )

    const commitResolution = async () => {
        const note = resolutionRemarks.trim()
        if (apiMode) {
            if (['Resolved', 'Rejected'].includes(resolutionDraft) && !note) {
                toast.error('Resolution remarks are required to resolve or reject an escalation.')
                return
            }
            setSubmitting(true)
            try {
                const updated = await setEscalationStatusViaApi(id, resolutionDraft, note)
                setRevision((value) => value + 1)
                setResolutionEdit({
                    recordId: id,
                    status: updated?.status || resolutionDraft,
                    remarks: updated?.resolutionNote || note,
                })
                setConfirmOpen(false)
                toast.success(`Escalation moved to ${resolutionDraft.toLowerCase()} in PostgreSQL.`)
            } catch (err) {
                toast.error(err?.message || 'The escalation status could not be updated.')
            } finally {
                setSubmitting(false)
            }
            return
        }

        const isTerminal = ['Resolved', 'Rejected'].includes(resolutionDraft)
        const updated = updateEscalation(effectiveRoleKey, id, {
            status: resolutionDraft,
            resolutionRemarks: note,
            resolvedAt: isTerminal ? new Date().toISOString() : null,
        })
        if (!updated) {
            toast.error('The escalation status could not be updated.')
            return
        }
        setRevision((value) => value + 1)
        setResolutionEdit({ recordId: id, status: updated.status, remarks: updated.resolutionRemarks || '' })
        setConfirmOpen(false)
        toast.success(`Escalation moved to ${resolutionDraft.toLowerCase()}.`)
    }

    if (apiMode && loadState.id !== id && !escalation) {
        return (
            <section className='space-y-5'>
                <button type='button' onClick={() => navigate(roleConfig.routeBase)} className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm font-semibold text-[var(--erp-ink)]'>
                    <ArrowLeft aria-hidden='true' size={17} /> Back to escalations
                </button>
                <div role='status' className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>Loading escalation…</div>
            </section>
        )
    }

    if (!escalation) {
        return (
            <section className='space-y-5'>
                <button type='button' onClick={() => navigate(roleConfig.routeBase)} className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm font-semibold text-[var(--erp-ink)]'>
                    <ArrowLeft aria-hidden='true' size={17} /> Back to escalations
                </button>
                <FeedbackState kind='permission' title='Escalation unavailable' description='This escalation does not exist or is outside your role and user scope.' />
            </section>
        )
    }

    const owner = formatEscalatedToDisplay(escalation)
    const workflowState = getWorkflowState(escalation.status, { dueAt: resolveByDate })
    const timelineEvents = buildWorkflowEvents({
        status: escalation.status,
        submittedLabel: 'Escalation raised',
        submittedBy: escalation.escalatedBy,
        submittedAt: escalation.escalatedAt || escalation.escalationDate,
        owner,
        remarks: escalation.resolutionNote || escalation.resolutionRemarks,
        decisionAt: escalation.resolvedAt,
        dueAt: resolveByDate,
    })
    const nextAction = isReceived
        ? (workflowState.terminal ? 'Resolution complete' : 'Review and update resolution status')
        : (workflowState.terminal ? 'Review the recorded outcome' : `Await response from ${owner}`)

    return (
        <section className='space-y-5'>
            <PageHeader
                title={escalation.escalationId || escalation.id}
                description={isReceived ? `Raised by ${escalation.escalatedBy}` : `Sent to ${owner}`}
                status={workflowState.key}
                context={isReceived ? 'Received escalation' : 'Campus escalation'}
                meta={<StatusBadge status={escalation.status} label={`Recorded status: ${escalation.status}`} />}
                actions={(
                    <button type='button' onClick={() => navigate(roleConfig.routeBase)} className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm font-semibold text-[var(--erp-ink)] cursor-pointer'>
                        <ArrowLeft aria-hidden='true' size={17} /> Back to escalations
                    </button>
                )}
            />

            <IntegrationNotice
                state={apiMode ? 'live' : 'demo'}
                title={apiMode ? 'Live Escalation Workflow (PostgreSQL)' : 'Browser-stored escalation workflow'}
                description={apiMode
                    ? 'Status updates, audit entries, and notifications are persisted in PostgreSQL.'
                    : 'Status changes are local to this browser when signed out.'}
            />

            <WorkflowContextBar
                owner={owner}
                due={resolveByDate ? formatDateTime(resolveByDate) : 'Not recorded'}
                priority={escalation.priority}
                nextAction={nextAction}
            />

            {workflowState.overdue && (
                <div role='alert' className='rounded-[var(--erp-radius-surface)] border border-[#F3B8C2] bg-[#FDECEF] px-4 py-3'>
                    <p className='text-sm font-semibold text-[#A51D35]'>Resolution overdue</p>
                    <p className='mt-0.5 text-sm text-[var(--erp-slate)]'>The {RESOLUTION_SLA_HOURS}-hour response window ended at {formatDateTime(resolveByDate)}.</p>
                </div>
            )}

            <div className='grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,0.6fr)]'>
                <div className='space-y-5'>
                    {isReceived && !workflowState.terminal && (
                        <Surface title='Resolution action' description='Review the complete escalation before recording a status change.' contentClassName='p-4 sm:p-5'>
                            <div className='grid gap-4 sm:grid-cols-2'>
                                <FormField id='resolution-status' label='Resolution status' hint={`Resolve or reject within ${RESOLUTION_SLA_HOURS} hours.`} required>
                                    <select value={resolutionDraft} onChange={(event) => setResolutionEdit({ recordId: id, status: event.target.value, remarks: resolutionRemarks })} className='min-h-10 w-full rounded-lg border border-[var(--erp-line-strong)] bg-white px-3 text-sm text-[var(--erp-ink)]'>
                                        {RECEIVED_RESOLUTION_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                                    </select>
                                </FormField>
                                <FormField id='resolution-remarks' label='Resolution remarks' hint='Required when resolving or rejecting.' required={['Resolved', 'Rejected'].includes(resolutionDraft)}>
                                    <textarea rows={3} value={resolutionRemarks} onChange={(event) => setResolutionEdit({ recordId: id, status: resolutionDraft, remarks: event.target.value })} className='w-full rounded-lg border border-[var(--erp-line-strong)] px-3 py-2 text-sm text-[var(--erp-ink)]' />
                                </FormField>
                            </div>
                            <div className='mt-4 flex justify-end'>
                                <button type='button' onClick={() => setConfirmOpen(true)} disabled={submitting || !resolutionDraft || (resolutionDraft === escalation.status && resolutionRemarks.trim() === (escalation.resolutionNote || escalation.resolutionRemarks || ''))} className='min-h-10 rounded-lg bg-[var(--erp-indigo)] px-4 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer'>
                                    Review status update
                                </button>
                            </div>
                        </Surface>
                    )}

                    <Surface title='Escalation information' contentClassName='p-4 sm:p-5'>
                        <dl className='grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'>
                            <Field label='Escalation date' value={escalation.escalationDate} />
                            <Field label='Escalated by' value={escalation.escalatedBy} />
                            <Field label='Sender role' value={escalation.escalatedByRole} />
                            <Field label='Escalated to' value={owner} />
                            <Field label='Resolution SLA' value={`${RESOLUTION_SLA_HOURS} hours`} />
                            <Field label='Resolve by' value={resolveByDate ? formatDateTime(resolveByDate) : '—'} />
                            {escalation.resolvedAt && <Field label='Resolved at' value={formatDateTime(escalation.resolvedAt)} />}
                            {(escalation.resolutionNote || escalation.resolutionRemarks) && (
                                <div className='sm:col-span-2 lg:col-span-3'>
                                    <Field label='Resolution remarks' value={escalation.resolutionNote || escalation.resolutionRemarks} />
                                </div>
                            )}
                        </dl>
                    </Surface>

                    <Surface title='Reported details' description='Original content supplied by the sender.' contentClassName='p-4 sm:p-5'>
                        <EscalationForm form={escalation} roleConfig={roleConfig} readOnly />
                    </Surface>
                </div>

                <WorkflowTimeline events={timelineEvents} description='Only timestamps stored with this escalation are shown.' />
            </div>

            {!apiMode && workflowState.terminal && (
                <IntegrationNotice
                    state='disconnected'
                    title='Reopen and complaint routing not connected'
                    description='Sign in for backend reopen/overflow routing.'
                />
            )}

            <ConfirmAction
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={commitResolution}
                title={`Move escalation to ${resolutionDraft}?`}
                description={apiMode ? 'Confirm before persisting status update to PostgreSQL.' : 'Confirm the new state before updating this browser-stored escalation.'}
                confirmLabel={submitting ? 'Updating…' : 'Update status'}
                tone={resolutionDraft === 'Rejected' ? 'danger' : 'primary'}
            >
                <p>The recorded status will change from <strong>{escalation.status}</strong> to <strong>{resolutionDraft}</strong>.</p>
            </ConfirmAction>
        </section>
    )
}

export default ViewEscalationPage
