import { useEffect, useMemo, useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { toast } from 'react-toastify'
import {
    DataTable,
    DataToolbar,
    IntegrationNotice,
    PageHeader,
    Pagination,
    StatusBadge,
    Surface,
} from '../../../Common/ui'
import { paginateRows } from '../../../Common/ui/dataTableState'
import { canUseAdminUsersApi, getAdminRolePermissionsApi, listAdminRolesApi, updateAdminRolePermissionsApi } from '../../../services/adminUsersApi'

/**
 * Admin RBAC roles matrix — server SoT via GET /admin/roles (+ /permissions).
 * Matches Super Admin: users are created through /admin/users; role grants are read from the API.
 */
const RolesPage = () => {
    const apiMode = canUseAdminUsersApi()
    const [roles, setRoles] = useState([])
    const [loadingRoles, setLoadingRoles] = useState(apiMode)
    const [rolesError, setRolesError] = useState('')
    const [selectedRole, setSelectedRole] = useState('')
    const [permissionRows, setPermissionRows] = useState([])
    const [loadingPerms, setLoadingPerms] = useState(false)
    const [permsError, setPermsError] = useState('')
    const [roleQuery, setRoleQuery] = useState('')
    const [catalogPage, setCatalogPage] = useState(1)
    const [catalogPageSize, setCatalogPageSize] = useState(10)
    const [permQuery, setPermQuery] = useState('')
    const [savingPerms, setSavingPerms] = useState(false)
    const [draftGranted, setDraftGranted] = useState({})

    useEffect(() => {
        if (!apiMode) {
            setRoles([])
            setLoadingRoles(false)
            setRolesError('')
            return undefined
        }
        let cancelled = false
        setLoadingRoles(true)
        listAdminRolesApi()
            .then((rows) => {
                if (cancelled) return
                const list = Array.isArray(rows) ? rows : []
                setRoles(list)
                setRolesError('')
                setSelectedRole((current) => current || list[0]?.id || '')
            })
            .catch((error) => {
                if (cancelled) return
                setRoles([])
                setRolesError(error?.message || 'Could not load roles from the server.')
            })
            .finally(() => {
                if (!cancelled) setLoadingRoles(false)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode])

    useEffect(() => {
        if (!apiMode || !selectedRole) {
            setPermissionRows([])
            setPermsError('')
            return undefined
        }
        let cancelled = false
        setLoadingPerms(true)
        getAdminRolePermissionsApi(selectedRole)
            .then((payload) => {
                if (cancelled) return
                const rows = Array.isArray(payload?.permissions) ? payload.permissions : []
                setPermissionRows(rows)
                setDraftGranted(Object.fromEntries(rows.map((row) => [row.code, Boolean(row.granted)])))
                setPermsError('')
            })
            .catch((error) => {
                if (cancelled) return
                setPermissionRows([])
                setPermsError(error?.message || 'Could not load role permissions.')
                toast.error(error?.message || 'Could not load role permissions.')
            })
            .finally(() => {
                if (!cancelled) setLoadingPerms(false)
            })
        return () => {
            cancelled = true
        }
    }, [apiMode, selectedRole])

    const filteredRoles = useMemo(() => {
        const q = roleQuery.trim().toLowerCase()
        if (!q) return roles
        return roles.filter((role) => [role.label, role.id].some((value) => String(value || '').toLowerCase().includes(q)))
    }, [roles, roleQuery])
    const rolePagination = paginateRows(filteredRoles, { page: catalogPage, pageSize: catalogPageSize })

    const filteredPermissions = useMemo(() => {
        const q = permQuery.trim().toLowerCase()
        if (!q) return permissionRows
        return permissionRows.filter((row) => [row.code, row.description]
            .some((value) => String(value || '').toLowerCase().includes(q)))
    }, [permissionRows, permQuery])

    const grantedCount = permissionRows.filter((row) => row.granted).length
    const selectedMeta = roles.find((role) => role.id === selectedRole)

    const columns = [
        { key: 'label', label: 'Role', required: true, render: (role) => <span className='font-semibold text-[var(--erp-ink)]'>{role.label}</span> },
        { key: 'id', label: 'Role key' },
        { key: 'userCount', label: 'Users', render: (role) => String(role.userCount ?? 0) },
        { key: 'permissionCount', label: 'Grants', render: (role) => String(role.permissionCount ?? 0) },
        {
            key: 'creatable',
            label: 'Creatable here',
            render: (role) => (role.creatable
                ? <StatusBadge status='Active' label='Yes via User Creation' />
                : <StatusBadge status='Pending' label='Seeded / restricted' />),
        },
    ]

    const permissionColumns = [
        { key: 'code', label: 'Permission', required: true, render: (row) => <code className='text-xs font-semibold text-[var(--erp-ink)]'>{row.code}</code> },
        { key: 'description', label: 'Description' },
        {
            key: 'granted',
            label: 'Granted',
            render: (row) => (
                <label className='inline-flex items-center gap-2 text-xs font-semibold text-[var(--erp-ink)]'>
                    <input
                        type='checkbox'
                        checked={Boolean(draftGranted[row.code])}
                        onChange={(event) => setDraftGranted((current) => ({ ...current, [row.code]: event.target.checked }))}
                    />
                    {draftGranted[row.code] ? 'Granted' : 'Not granted'}
                </label>
            ),
        },
    ]

    const savePermissions = async () => {
        if (!selectedRole) return
        setSavingPerms(true)
        try {
            const granted = Object.entries(draftGranted).filter(([, on]) => on).map(([code]) => code)
            const payload = await updateAdminRolePermissionsApi(selectedRole, granted)
            const rows = Array.isArray(payload?.permissions) ? payload.permissions : []
            setPermissionRows(rows)
            setDraftGranted(Object.fromEntries(rows.map((row) => [row.code, Boolean(row.granted)])))
            toast.success('Role permissions saved.')
        } catch (error) {
            toast.error(error?.message || 'Could not save role permissions.')
        } finally {
            setSavingPerms(false)
        }
    }

    return (
        <section className='space-y-5'>
            <PageHeader
                title='Roles and access'
                description='Server role catalog and permission grants used by Admin User Creation and API authorization.'
                context={apiMode
                    ? `${roles.length} roles · ${selectedMeta ? `${grantedCount} grants on ${selectedMeta.label}` : 'select a role'}`
                    : 'API required'}
            />

            <IntegrationNotice
                state={apiMode ? 'connected' : 'demo'}
                title={apiMode ? 'Connected to Admin RBAC APIs' : 'Admin RBAC API is off'}
                description={apiMode
                    ? 'Roles and grants load from GET /admin/roles. Authorized administrators can save grant changes. Staff logins stay on User Creation (/admin/users).'
                    : 'Sign in with a campus Admin session to load the live role catalog. Local browser role toggles are not used as the system of record.'}
            />

            {!apiMode ? (
                <Surface title='Roles unavailable offline' description='This page no longer edits a browser-only permission matrix.'>
                    <p className='text-sm text-[var(--erp-muted)]'>Connect the API and open this screen again as Admin or Super Admin.</p>
                </Surface>
            ) : (
                <div className='grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]'>
                    <Surface title='System role catalog' description='Loaded from the server for this campus.'>
                        {rolesError ? <p className='mb-3 text-sm text-[var(--erp-red)]' role='alert'>{rolesError}</p> : null}
                        {loadingRoles ? (
                            <p className='text-sm text-[var(--erp-muted)]'>Loading roles…</p>
                        ) : (
                            <>
                                <DataToolbar
                                    query={roleQuery}
                                    onQueryChange={(value) => { setRoleQuery(value); setCatalogPage(1) }}
                                    searchPlaceholder='Search roles'
                                    resultCount={filteredRoles.length}
                                    onReset={() => { setRoleQuery(''); setCatalogPage(1) }}
                                />
                                <DataTable
                                    caption='System roles'
                                    rows={rolePagination.rows}
                                    columns={columns}
                                    rowKey='id'
                                    emptyTitle='No roles returned'
                                    emptyDescription='The Admin roles API returned an empty catalog.'
                                    renderActions={(role) => (
                                        <button
                                            type='button'
                                            onClick={() => setSelectedRole(role.id)}
                                            className={`min-h-9 rounded-lg border px-3 text-xs font-semibold ${selectedRole === role.id ? 'border-[var(--erp-indigo)] bg-[var(--erp-indigo-soft)] text-[var(--erp-indigo)]' : 'border-[var(--erp-line-strong)] text-[var(--erp-ink)]'}`}
                                        >
                                            {selectedRole === role.id ? 'Selected' : 'View grants'}
                                        </button>
                                    )}
                                />
                                <Pagination
                                    {...rolePagination}
                                    onPageChange={setCatalogPage}
                                    onPageSizeChange={(value) => { setCatalogPageSize(value); setCatalogPage(1) }}
                                    pageSizeOptions={[5, 10, 25]}
                                />
                            </>
                        )}
                    </Surface>

                    <Surface
                        title={selectedMeta ? `${selectedMeta.label} permissions` : 'Role permissions'}
                        description='API authorization codes for the selected role.'
                        contentClassName='p-4 sm:p-5'
                    >
                        <div className='mb-4 flex items-start gap-2 rounded-xl border border-[var(--erp-line)] bg-[var(--erp-canvas)] p-3'>
                            <ShieldCheck aria-hidden='true' size={18} className='mt-0.5 text-[var(--erp-indigo)]' />
                            <p className='text-xs text-[var(--erp-muted)]'>
                                Changing who can sign in is done under User Creation. Grant changes are saved on the server and cannot remove your own role-management permissions.
                            </p>
                        </div>
                        {permsError ? <p className='mb-3 text-sm text-[var(--erp-red)]' role='alert'>{permsError}</p> : null}
                        {loadingPerms ? (
                            <p className='text-sm text-[var(--erp-muted)]'>Loading permissions…</p>
                        ) : (
                            <>
                                <DataToolbar
                                    query={permQuery}
                                    onQueryChange={setPermQuery}
                                    searchPlaceholder='Search permission code'
                                    resultCount={filteredPermissions.length}
                                    onReset={() => setPermQuery('')}
                                />
                                <DataTable
                                    caption='Role permissions'
                                    rows={filteredPermissions}
                                    columns={permissionColumns}
                                    rowKey='code'
                                    emptyTitle='No permissions listed'
                                    emptyDescription='Select a role from the catalog, or this role has an empty grant set.'
                                />
                                <div className='mt-4'>
                                    <button
                                        type='button'
                                        disabled={savingPerms || !selectedRole}
                                        onClick={savePermissions}
                                        className='inline-flex min-h-10 items-center rounded-lg bg-[var(--erp-indigo)] px-4 text-sm font-semibold text-white disabled:opacity-60'
                                    >
                                        {savingPerms ? 'Saving…' : 'Save permissions'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Surface>
                </div>
            )}
        </section>
    )
}

export default RolesPage
