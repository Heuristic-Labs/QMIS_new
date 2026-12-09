import React from 'react'
import { NavLink, useNavigate, useParams } from 'react-router-dom'
import { documentStatusColor, recordStatusBadgeColor, recordToDocumentSlots } from './employeeDocumentsData'
import useDocumentRecords from '../useDocumentRecords'
import { ADMIN_EMPLOYEE_DOCUMENT_PATHS } from '../documentRoutePaths'
import { openStoredDocument } from '../../../../services/documentsApi'

const readOnlyClass =
    'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-[#F9FAFB] cursor-not-allowed'

const ReadOnlyField = ({ label, value }) => (
    <div className='flex flex-col gap-y-2'>
        <label className='text-base font-medium text-[#1E1E1E]'>{label}</label>
        <input type='text' readOnly value={value || '—'} className={readOnlyClass} />
    </div>
)

const ViewEmployeeDocuments = ({ paths = ADMIN_EMPLOYEE_DOCUMENT_PATHS } = {}) => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { records, status, error } = useDocumentRecords('employees')
    const record = records.find((item) => String(item.id) === String(id))

    if (status === 'loading') return <p className='text-[#667085]'>Loading employee documents…</p>
    if (status === 'error' || status === 'unavailable') return <p className='text-[#667085]'>{error || 'Documents unavailable offline.'}</p>

    if (!record) {
        return (
            <section className='space-y-4'>
                <p className='text-[#667085]'>Employee document record not found.</p>
                <NavLink to={paths.list} className='text-[#515DEF] hover:underline text-sm font-medium'>
                    Back to list
                </NavLink>
            </section>
        )
    }

    const documentSlots = recordToDocumentSlots(record)

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4'>
                <h2 className='text-xl font-semibold text-black'>Employee Document Details</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    View submitted documents for{' '}
                    <span className='font-medium text-[#1E1E1E]'>{record.employeeName}</span>.
                </p>

                <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:mt-8 mt-2'>
                    <ReadOnlyField label='Employee ID:' value={record.employeeId} />
                    <ReadOnlyField label='Employee Name:' value={record.employeeName} />
                    <ReadOnlyField label='Submitted Date:' value={record.submittedDate} />
                    <div className='flex flex-col gap-y-2'>
                        <label className='text-base font-medium text-[#1E1E1E]'>Status:</label>
                        <div className='py-3'>
                            <span
                                className={`px-2 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                                    recordStatusBadgeColor[record.status]
                                }`}
                            >
                                {record.status}
                            </span>
                        </div>
                    </div>
                    <div className='col-span-3 flex flex-col gap-y-3'>
                        <h2 className='text-xl font-semibold text-black'>Documents</h2>
                        {documentSlots.length === 0 ? (
                            <p className='text-sm text-[#667085]'>No documents uploaded.</p>
                        ) : (
                            documentSlots.map((slot) => (
                                <div
                                    key={slot.key}
                                    className='flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E7EC] p-3'
                                >
                                    <div>
                                        <p className='text-sm font-medium text-[#1E1E1E]'>{slot.label}</p>
                                        <p className='text-xs text-[#667085]'>{slot.fileName || 'No file'}</p>
                                    </div>
                                    <div className='flex items-center gap-3'>
                                        <span className={`text-sm font-medium ${documentStatusColor[slot.status] || ''}`}>
                                            {slot.status}
                                        </span>
                                        {slot.downloadUrl ? (
                                            <button
                                                type='button'
                                                onClick={() => openStoredDocument(slot.downloadUrl).catch(() => {})}
                                                className='text-sm font-semibold text-[#515DEF] hover:underline cursor-pointer'
                                            >
                                                Open
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            <div className='flex sm:justify-end justify-center gap-x-4 mt-6 flex-wrap'>
                <button
                    type='button'
                    onClick={() => navigate(paths.list)}
                    className='bg-white text-[#515DEF] text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:bg-[#515DEF] hover:text-white hover:border-[#515DEF] transition-all duration-200 cursor-pointer md:w-auto w-full'
                >
                    Back
                </button>
                <NavLink
                    to={paths.edit(record.id)}
                    className='bg-[#515DEF] text-white text-sm text-center px-12 py-2 rounded-md border border-[#515DEF] hover:opacity-90 transition-all duration-200 cursor-pointer md:w-auto w-full'
                >
                    Edit
                </NavLink>
            </div>
        </section>
    )
}

export default ViewEmployeeDocuments
