import React from 'react'
import { NavLink } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import CreateUserPage from '../../../Common/RBAC/CreateUserPage'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import {
    DEFAULT_USER_FORM,
    createUserViaApi,
    isAdminUsersApiActive,
} from '../../../Common/RBAC/createdUsersData'

const ROUTE_BASE = '/admin/rbac/user-creation'

const AdminCreateUserPage = () => {
    const apiMode = isAdminUsersApiActive()

    if (!apiMode) {
        return (
            <section className='space-y-6'>
                <NavLink
                    to={ROUTE_BASE}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors'
                >
                    <ArrowLeft size={18} />
                    Back to user list
                </NavLink>
                <IntegrationNotice
                    state='failed'
                    title='Admin users API required'
                    description='Staff logins are not created in the browser. Sign in with a campus Admin session to create users through /admin/users.'
                />
            </section>
        )
    }

    return (
        <CreateUserPage
            routeBase={ROUTE_BASE}
            defaultForm={DEFAULT_USER_FORM}
            onSubmit={createUserViaApi}
            pageDescription='Create a staff login. The user must change the password at first sign-in.'
            passwordLabel='Password (optional)'
            passwordPlaceholder='Leave blank to generate a temporary password'
            passwordHelp='At least 10 characters with a letter and a number. If left blank, a temporary password is generated and shown once after saving.'
            onSuccess={(result, navigate) => {
                // The temporary password travels in router state only: it is shown once on the
                // list page and is gone after a refresh. It is never stored.
                navigate(ROUTE_BASE, {
                    state: result.temporaryPassword
                        ? {
                            credential: {
                                name: result.user.name,
                                email: result.user.email,
                                staffCode: result.user.id,
                                temporaryPassword: result.temporaryPassword,
                                reason: 'created',
                            },
                        }
                        : null,
                })
            }}
        />
    )
}

export default AdminCreateUserPage
