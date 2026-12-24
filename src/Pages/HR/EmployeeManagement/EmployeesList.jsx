'use no memo'
import React, { useMemo, useState } from 'react'
import { NavLink, useSearchParams } from 'react-router-dom'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { Calendar, Download } from 'lucide-react'
import { toast } from 'react-toastify'
import { ConfirmAction, DataTable } from '../../../Common/ui'
import { DEPARTMENTS, EMPLOYEE_CATEGORIES, EMPLOYEE_STATUSES } from '../domain/hrStatus'
import { getEmployees, hydrateHrStore, saveEmployeesNow } from '../domain/hrStore'
import { createStaff, resetStaffPassword } from '../../../services/hrApi'
import { HrExport, Modal, PageIntro, PrimaryButton, SearchBox, Select, TableWrap, Badge, inputClass } from '../components/HrUi'
import { matches, useFilters, useHrTick } from '../components/hrUiState'

/** Portal role titles HR can assign so a login is created. Must match backend role aliases. */
const PORTAL_ROLES = [
    'Teacher',
    'Coordinator',
    'Librarian',
    'Driver',
    'PRM',
    'PRO',
    'GateKeeper',
    'ITSupportManager',
    'CanteenManager',
    'HousekeepingManager',
    'MaintenanceManager',
    'TransportManager',
    'HostelWarden',
    'StationeryStoreManager',
]

const emptyForm = {
    name: '', gender: 'Female', dateOfBirth: '', contact: '', email: '', address: '',
    department: 'Academic', designation: '', joiningDate: '', status: 'Active', reportingManager: '',
    role: 'Teacher', qualification: '', experience: '', emergencyContact: '', employmentType: 'Full Time',
    category: 'Academics', grossSalary: '',
}

const DATE_FIELDS = new Set(['dateOfBirth', 'joiningDate'])

/** Parse HR date strings (DD-MM-YYYY or YYYY-MM-DD) into a Date for the picker. */
const parseHrDate = (value) => {
    const text = String(value || '').trim()
    if (!text) return null
    const dmy = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/)
    if (dmy) {
        const day = Number(dmy[1])
        const month = Number(dmy[2])
        const year = Number(dmy[3])
        const date = new Date(year, month - 1, day)
        return Number.isNaN(date.getTime()) ? null : date
    }
    const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)
    if (iso) {
        const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
        return Number.isNaN(date.getTime()) ? null : date
    }
    const fallback = new Date(text)
    return Number.isNaN(fallback.getTime()) ? null : fallback
}

const formatHrDate = (date) => {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return ''
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    return `${day}-${month}-${year}`
}

const fieldLabel = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (char) => char.toUpperCase())

const EmployeesList = () => {
    const tick = useHrTick()
    const [params] = useSearchParams()
    const rows = useMemo(() => {
        void tick
        return getEmployees()
    }, [tick])
    const { filters, set, clear } = useFilters({ search: '', department: params.get('department') || '', status: '', category: '' })
    const [exportOpen, setExportOpen] = useState(false)
    const [form, setForm] = useState(null)
    const [statusCandidate, setStatusCandidate] = useState(null)
    const [saving, setSaving] = useState(false)
    const [credentials, setCredentials] = useState(null)

    const filtered = rows.filter((row) => (
        (!filters.search || matches(`${row.id} ${row.name} ${row.designation}`, filters.search))
        && (!filters.department || row.department === filters.department)
        && (!filters.status || row.status === filters.status)
        && (!filters.category || row.category === filters.category)
    ))

    const showCredentials = (payload) => {
        if (!payload?.temporaryPassword) return
        setCredentials({
            employeeCode: payload.id || payload.employeeCode || '',
            email: payload.email || payload.loginEmail || '',
            temporaryPassword: payload.temporaryPassword,
        })
    }

    const save = async (event) => {
        event.preventDefault()
        if (!form.name.trim()) return toast.error('Employee name is required.')
        if (!form.email?.trim()) return toast.error('Email is required for the portal login.')
        if (!form.designation.trim() || !form.joiningDate) return toast.error('Designation and joining date are required.')
        if (!form.role?.trim()) return toast.error('Pick a portal Role (e.g. Teacher) so a login can be created.')
        setSaving(true)
        try {
            if (form.id) {
                const current = getEmployees()
                await saveEmployeesNow(current.map((row) => (row.id === form.id ? { ...row, ...form, grossSalary: Number(form.grossSalary) || 0 } : row)))
                toast.success('Employee updated.')
                setForm(null)
            } else {
                // POST /hr/staff creates the employee + login and returns temporaryPassword once.
                const created = await createStaff({
                    ...form,
                    grossSalary: Number(form.grossSalary) || 0,
                    otherAllowance: 0,
                    specialDeduction: 0,
                    otherEmployerBenefits: 0,
                })
                await hydrateHrStore().catch(() => {})
                setForm(null)
                if (created?.temporaryPassword) {
                    showCredentials(created)
                    toast.success('Employee created. Copy the temporary password now — it is shown only once.')
                } else {
                    toast.success('Employee created. Use Reset Password if you need a temporary login password.')
                }
            }
        } catch (err) {
            toast.error(err?.message || 'Could not save employee.')
        } finally {
            setSaving(false)
        }
    }

    const setStatus = async (employee, status) => {
        setSaving(true)
        try {
            await saveEmployeesNow(getEmployees().map((row) => (row.id === employee.id ? { ...row, status } : row)))
            toast.success(`${employee.name} marked ${status}.`)
            setStatusCandidate(null)
        } catch (err) {
            await hydrateHrStore().catch(() => {})
            toast.error(err?.message || 'Could not update employee status.')
        } finally {
            setSaving(false)
        }
    }

    const handleResetPassword = async (employee) => {
        try {
            const result = await resetStaffPassword(employee.id)
            showCredentials({
                id: result.employeeCode || employee.id,
                email: result.loginEmail || result.email || employee.email,
                temporaryPassword: result.temporaryPassword,
            })
            toast.success('Temporary password issued. Copy it now — it is shown only once.')
        } catch (err) {
            toast.error(err?.message || 'Could not reset password. Check that Role is a portal role like Teacher.')
        }
    }

    const columns = [
        { key: 'id', label: 'Employee ID', required: true },
        { key: 'name', label: 'Name', required: true },
        { key: 'department', label: 'Department' },
        { key: 'category', label: 'Category' },
        { key: 'designation', label: 'Designation' },
        { key: 'status', label: 'Status', render: (employee) => <Badge value={employee.status} /> },
        { key: 'joiningDate', label: 'Joining Date' },
    ]

    return (
        <section>
            <PageIntro text='Create, view, and update one employee record used across recruitment, payroll, and exit.'>
                <div className='flex justify-end mb-4'><PrimaryButton onClick={clear}>Clear Filters</PrimaryButton></div>
                <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4'>
                    <SearchBox value={filters.search} onChange={set('search')} placeholder='Employee ID, name...' />
                    <Select label='Department' value={filters.department} onChange={set('department')} options={DEPARTMENTS} />
                    <Select label='Category' value={filters.category} onChange={set('category')} options={EMPLOYEE_CATEGORIES} />
                    <Select label='Status' value={filters.status} onChange={set('status')} options={EMPLOYEE_STATUSES} />
                </div>
            </PageIntro>
            <TableWrap title='Employees List' action={(
                <>
                    <PrimaryButton onClick={() => setForm({ ...emptyForm })}>Add Employee</PrimaryButton>
                    <button type='button' onClick={() => setExportOpen(true)} className='bg-[#515DEF] text-white text-sm px-4 py-2 rounded-md flex items-center gap-2 cursor-pointer'><Download size={16} /> Export</button>
                </>
            )}>
                <DataTable
                    caption='HR employee register'
                    rows={filtered}
                    columns={columns}
                    rowKey='id'
                    emptyTitle='No employees match these filters'
                    emptyDescription='Clear one or more filters, or add an employee if you have permission.'
                    renderActions={(employee) => (
                        <>
                            <NavLink to={`/hr/employee-management/employee-profile/${employee.id}`} className='inline-flex min-h-9 items-center rounded-md border border-[#D9D9D9] px-3 text-xs font-semibold text-[#344054] hover:bg-[#F2F4F7]'>View</NavLink>
                            <button type='button' className='min-h-9 rounded-md border border-[#515DEF] px-3 text-xs font-semibold text-[#515DEF] hover:bg-[#F1F2FF]' onClick={() => setForm(employee)}>Edit</button>
                            <button
                                type='button'
                                className='min-h-9 rounded-md border border-[#667085] px-3 text-xs font-semibold text-[#344054] hover:bg-[#F2F4F7]'
                                onClick={() => handleResetPassword(employee)}
                            >
                                Reset Password
                            </button>
                            <button
                                type='button'
                                className={`min-h-9 rounded-md px-3 text-xs font-semibold ${employee.status === 'Inactive' ? 'border border-[#039855] text-[#027A48] hover:bg-[#ECFDF3]' : 'border border-[#D92D20] text-[#B42318] hover:bg-[#FEF3F2]'}`}
                                onClick={() => setStatusCandidate({ employee, status: employee.status === 'Inactive' ? 'Active' : 'Inactive' })}
                            >
                                {employee.status === 'Inactive' ? 'Activate' : 'Deactivate'}
                            </button>
                        </>
                    )}
                />
                <p className='text-sm text-[#515DEF] mt-4'>Showing {filtered.length} of {rows.length} employees</p>
            </TableWrap>
            {form && (
                <Modal title={form.id ? 'Edit Employee' : 'Add Employee'} onClose={() => setForm(null)} wide>
                    <form onSubmit={save} className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        {['name', 'gender', 'dateOfBirth', 'contact', 'email', 'address', 'designation', 'joiningDate', 'reportingManager', 'role', 'qualification', 'experience', 'emergencyContact', 'grossSalary'].map((key) => (
                            <label key={key} className='text-sm text-[#808080]'>
                                {fieldLabel(key)}
                                {DATE_FIELDS.has(key) ? (
                                    <div className='relative mt-1'>
                                        <DatePicker
                                            selected={parseHrDate(form[key])}
                                            onChange={(date) => setForm({ ...form, [key]: formatHrDate(date) })}
                                            dateFormat='dd-MM-yyyy'
                                            placeholderText='DD-MM-YYYY'
                                            isClearable
                                            showMonthDropdown
                                            showYearDropdown
                                            dropdownMode='select'
                                            maxDate={key === 'dateOfBirth' ? new Date() : undefined}
                                            className={`${inputClass} w-full pr-10`}
                                            wrapperClassName='w-full'
                                        />
                                        <Calendar size={16} className='absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] pointer-events-none' />
                                    </div>
                                ) : key === 'gender' ? (
                                    <select
                                        className={`${inputClass} mt-1`}
                                        value={form[key] || ''}
                                        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                                    >
                                        <option>Female</option>
                                        <option>Male</option>
                                        <option>Other</option>
                                    </select>
                                ) : key === 'role' ? (
                                    <select
                                        className={`${inputClass} mt-1`}
                                        value={form[key] || 'Teacher'}
                                        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                                    >
                                        {PORTAL_ROLES.map((role) => (
                                            <option key={role} value={role}>{role}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        className={`${inputClass} mt-1`}
                                        value={form[key] || ''}
                                        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
                                    />
                                )}
                            </label>
                        ))}
                        <Select label='Department' value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })} options={DEPARTMENTS} allLabel='Select' />
                        <Select label='Category' value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} options={EMPLOYEE_CATEGORIES} allLabel='Select' />
                        <Select label='Status' value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} options={EMPLOYEE_STATUSES} allLabel='Select' />
                        <label className='text-sm text-[#808080]'>Employment Type
                            <select className={`${inputClass} mt-1`} value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value })}>
                                <option>Full Time</option><option>Part Time</option>
                            </select>
                        </label>
                        <p className='md:col-span-2 text-xs text-[#667085]'>
                            Role must be a portal role (e.g. Teacher) so a sign-in account is created. The temporary password is shown only once after Save or Reset Password.
                        </p>
                        <div className='md:col-span-2 flex justify-end'>
                            <PrimaryButton type='submit' disabled={saving}>{saving ? 'Saving…' : 'Save'}</PrimaryButton>
                        </div>
                    </form>
                </Modal>
            )}
            {credentials && (
                <Modal title='Temporary login password' onClose={() => setCredentials(null)}>
                    <div className='space-y-3 text-sm text-[#344054]'>
                        <p>Copy these credentials now. The temporary password is not emailed and cannot be shown again.</p>
                        <div className='rounded-xl border border-[#D0D5DD] bg-[#F9FAFB] p-3 space-y-2'>
                            <p><span className='text-[#667085]'>Employee:</span> <strong>{credentials.employeeCode}</strong></p>
                            <p><span className='text-[#667085]'>Email / login:</span> <strong>{credentials.email}</strong></p>
                            <p>
                                <span className='text-[#667085]'>Temporary password:</span>{' '}
                                <code className='rounded bg-white px-2 py-1 border border-[#E4E7EC] font-mono text-[#101828]'>
                                    {credentials.temporaryPassword}
                                </code>
                            </p>
                        </div>
                        <p className='text-xs text-[#667085]'>They must change this password on first sign-in.</p>
                        <div className='flex justify-end gap-2'>
                            <button
                                type='button'
                                className='min-h-9 rounded-md border border-[#515DEF] px-3 text-xs font-semibold text-[#515DEF]'
                                onClick={async () => {
                                    try {
                                        await navigator.clipboard.writeText(
                                            `Email: ${credentials.email}\nPassword: ${credentials.temporaryPassword}`,
                                        )
                                        toast.success('Copied email and temporary password.')
                                    } catch {
                                        toast.error('Could not copy. Select the password manually.')
                                    }
                                }}
                            >
                                Copy
                            </button>
                            <PrimaryButton type='button' onClick={() => setCredentials(null)}>Done</PrimaryButton>
                        </div>
                    </div>
                </Modal>
            )}
            <ConfirmAction
                open={Boolean(statusCandidate)}
                onClose={() => setStatusCandidate(null)}
                onConfirm={() => statusCandidate && setStatus(statusCandidate.employee, statusCandidate.status)}
                title={`${statusCandidate?.status === 'Active' ? 'Activate' : 'Deactivate'} employee?`}
                description='This updates the employee status on the server. An inactive employee cannot sign in.'
                confirmLabel={statusCandidate?.status === 'Active' ? 'Activate employee' : 'Deactivate employee'}
                tone={statusCandidate?.status === 'Inactive' ? 'danger' : 'primary'}
                busy={saving}
            >
                <p><strong>{statusCandidate?.employee.name}</strong> will be marked {statusCandidate?.status?.toLowerCase()}. The status is saved to the employee record and remains after refresh.</p>
            </ConfirmAction>
            <HrExport open={exportOpen} setOpen={setExportOpen} filename='hr-employees' rows={filtered.map(({ id, name, department, category, designation, status, joiningDate }) => ({ id, name, department, category, designation, status, joiningDate }))} />
        </section>
    )
}

export default EmployeesList
