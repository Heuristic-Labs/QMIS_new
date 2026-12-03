import React from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { IntegrationNotice, PageHeader, Surface } from '../../../Common/ui'

/**
 * Honest placeholder for legacy Admin create/sub-route URLs whose writes are owned
 * by a dedicated workspace (RBAC, Librarian, Transport Manager, Finance, Principal, Teacher).
 */
export default function AdminDelegatedActionNotice({
    title,
    description,
    ownerLabel,
    noticeTitle = 'Write workflow handled in dedicated module',
    noticeDescription,
    backTo = '/admin/dashboard',
    backLabel = 'Back',
    primaryTo,
    primaryLabel,
}) {
    return (
        <section className='space-y-5'>
            <NavLink
                to={backTo}
                className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors'
            >
                <ArrowLeft size={16} />
                {backLabel}
            </NavLink>

            <PageHeader
                title={title}
                description={description}
                context={ownerLabel}
            />

            <Surface title={noticeTitle} contentClassName='p-4 sm:p-5 space-y-4'>
                <IntegrationNotice
                    state='disconnected'
                    title={noticeTitle}
                    description={noticeDescription}
                />
                {primaryTo && primaryLabel ? (
                    <NavLink
                        to={primaryTo}
                        className='inline-flex items-center rounded-lg bg-[#515DEF] px-4 py-2 text-sm font-semibold text-white hover:opacity-90'
                    >
                        {primaryLabel}
                    </NavLink>
                ) : null}
            </Surface>
        </section>
    )
}
