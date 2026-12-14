import React, { useState } from 'react'
import { toast } from 'react-toastify'
import {
    ACADEMIC_YEARS,
    BOOKS_CLOSURE_TOGGLES,
    CURRENCIES,
    DATE_FORMATS,
    FINANCIAL_YEAR_STARTS,
    GENERAL_SETTINGS,
    NUMBER_FORMATS,
    TERM_STRUCTURES,
} from '../settingsData'
import {
    FormField,
    FormGrid,
    SettingRow,
    SettingsPanel,
    fieldClass,
} from './SettingsShared'
import { useFinance } from '../../financeDomain/FinanceContext'
import { canWriteFinance } from '../../financeDomain/financeRoleAccess'
import { formatDisplayDateTime } from '../../financeDomain/financeHelpers'
import { useAuth } from '../../../../context/AuthContext'
import ConfirmAction from '../../../../Common/ui/ConfirmAction'

const GeneralTab = () => {
    const [general, setGeneral] = useState(GENERAL_SETTINGS)
    const [booksClosure, setBooksClosure] = useState(BOOKS_CLOSURE_TOGGLES)
    const { role } = useAuth()
    const { financePersistence, applyHrConcessions, financeStatus } = useFinance()
    const canApply = canWriteFinance(role)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [applying, setApplying] = useState(false)

    const updateGeneral = (key, value) => {
        setGeneral((prev) => ({ ...prev, [key]: value }))
    }

    const toggleBooksClosure = (id) => {
        setBooksClosure((prev) =>
            prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
        )
    }

    const handleApplyHrConcessions = async () => {
        if (applying || !canApply) return
        setApplying(true)
        try {
            const result = await applyHrConcessions()
            if (!result?.success) {
                toast.error(result?.message || 'Could not apply HR concessions.')
                return
            }
            const applied = Number(result.applied || 0)
            const skipped = Number(result.skipped || 0)
            if (applied > 0) {
                toast.success(`Applied ${applied} staff-child concession${applied === 1 ? '' : 's'} to fee installments${skipped ? ` (${skipped} skipped)` : ''}.`)
            } else {
                toast.info(skipped
                    ? `No new concessions applied (${skipped} skipped — student not in Finance roster, or percent missing).`
                    : 'No Approved HR staff-child concessions on the server. In HR → Child Concession, create one and click Approve first.')
            }
            setConfirmOpen(false)
        } finally {
            setApplying(false)
        }
    }

    return (
        <div className='space-y-6'>
            <SettingsPanel title='Institution & financial year'>
                <FormGrid>
                    <FormField label='School / Institution Name'>
                        <input
                            type='text'
                            value={general.institutionName}
                            onChange={(event) => updateGeneral('institutionName', event.target.value)}
                            className={fieldClass}
                        />
                    </FormField>
                    <FormField label='GSTIN'>
                        <input
                            type='text'
                            value={general.gstin}
                            onChange={(event) => updateGeneral('gstin', event.target.value)}
                            className={fieldClass}
                        />
                    </FormField>
                    <FormField label='Current Academic Year'>
                        <select
                            value={general.academicYear}
                            onChange={(event) => updateGeneral('academicYear', event.target.value)}
                            className={fieldClass}
                        >
                            {ACADEMIC_YEARS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                    <FormField label='Financial Year Start Month'>
                        <select
                            value={general.financialYearStart}
                            onChange={(event) => updateGeneral('financialYearStart', event.target.value)}
                            className={fieldClass}
                        >
                            {FINANCIAL_YEAR_STARTS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                </FormGrid>
            </SettingsPanel>

            <SettingsPanel title='Currency & formatting'>
                <FormGrid>
                    <FormField label='Currency'>
                        <select
                            value={general.currency}
                            onChange={(event) => updateGeneral('currency', event.target.value)}
                            className={fieldClass}
                        >
                            {CURRENCIES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                    <FormField label='Number Format'>
                        <select
                            value={general.numberFormat}
                            onChange={(event) => updateGeneral('numberFormat', event.target.value)}
                            className={fieldClass}
                        >
                            {NUMBER_FORMATS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                    <FormField label='Date Format'>
                        <select
                            value={general.dateFormat}
                            onChange={(event) => updateGeneral('dateFormat', event.target.value)}
                            className={fieldClass}
                        >
                            {DATE_FORMATS.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                    <FormField label='Default Term Structure'>
                        <select
                            value={general.termStructure}
                            onChange={(event) => updateGeneral('termStructure', event.target.value)}
                            className={fieldClass}
                        >
                            {TERM_STRUCTURES.map((item) => (
                                <option key={item} value={item}>{item}</option>
                            ))}
                        </select>
                    </FormField>
                </FormGrid>
            </SettingsPanel>

            <SettingsPanel title='Books closure'>
                {booksClosure.map((item) => (
                    <SettingRow
                        key={item.id}
                        label={item.label}
                        sub={item.sub}
                        enabled={item.enabled}
                        onChange={() => toggleBooksClosure(item.id)}
                    />
                ))}
            </SettingsPanel>

            <SettingsPanel
                title='HR staff-child concessions'
                sub='Copies approved HR concessions onto matching fee installments. Does nothing when none are approved.'
                action={canApply ? (
                    <button
                        type='button'
                        onClick={() => setConfirmOpen(true)}
                        disabled={applying || financeStatus === 'loading'}
                        className='min-h-9 rounded-lg bg-[#515DEF] px-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer'
                    >
                        Apply HR concessions
                    </button>
                ) : null}
            >
                <p className='text-sm text-[#667085]'>
                    {canApply
                        ? 'Account Head / Finance Manager can pull approved HR staff-child concessions into the live fee register.'
                        : 'Only Account Head / Finance Manager can apply HR concessions.'}
                </p>
            </SettingsPanel>

            <SettingsPanel title='Finance storage' sub='Connection status'>
                <div className='space-y-3 text-sm text-[#667085]'>
                    <p>Status: <span className='font-medium text-[#1E1E1E]'>{financePersistence?.apiEnabled ? 'Connected' : 'Offline'}</span></p>
                    <p>
                        Last saved:{' '}
                        <span className='text-[#1E1E1E]'>
                            {financePersistence?.lastSavedAt
                                ? formatDisplayDateTime(financePersistence.lastSavedAt)
                                : 'Not saved yet'}
                        </span>
                    </p>
                </div>
            </SettingsPanel>

            <ConfirmAction
                open={confirmOpen}
                onClose={() => (!applying ? setConfirmOpen(false) : undefined)}
                onConfirm={handleApplyHrConcessions}
                title='Apply HR staff-child concessions?'
                description='Approved HR concessions will update matching student fee installments. Students without a match are skipped. Nothing is invented.'
                confirmLabel={applying ? 'Applying…' : 'Apply now'}
                busy={applying}
            />
        </div>
    )
}

export default GeneralTab
