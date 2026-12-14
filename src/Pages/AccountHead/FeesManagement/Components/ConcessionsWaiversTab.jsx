import React, { useMemo, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { toast } from 'react-toastify'
import {
    AlertCircle,
    Eye,
    GraduationCap,
    RefreshCw,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react'
import ConcessionDetailsOffcanvas from './ConcessionDetailsOffcanvas'
import {
    CONCESSION_DISTRIBUTION,
    CONCESSION_TYPES,
    CONCESSIONS_SUMMARY,
    MONTHLY_CONCESSION_TREND,
    concessionDedBadgeColor,
    concessionStatusBadgeColor,
} from '../feesManagementData'
import { useFinance } from '../../financeDomain/FinanceContext'
import { canWriteFinance } from '../../financeDomain/financeRoleAccess'
import { formatCurrency } from '../../financeDomain/financeHelpers'
import { useAuth } from '../../../../context/AuthContext'
import ConfirmAction from '../../../../Common/ui/ConfirmAction'

const thClass = 'px-2 py-3.5 text-[#0C1E5B] font-medium uppercase'
const tdClass = 'px-2 py-4 text-[#667085]'

const ICON_TONES = {
    info: 'bg-[#515DEF1A] text-[#515DEF]',
    success: 'bg-[#4CAF501A] text-[#4CAF50]',
    danger: 'bg-[#FF57221A] text-[#FF5722]',
}

const SUMMARY_ICONS = {
    'Total Concessions': Wallet,
    Scholarships: GraduationCap,
    'Sibling Discounts': Users,
    'Special Waivers': AlertCircle,
}

const Panel = ({ title, subtitle, children, action, className = '' }) => (
    <div className={`bg-white rounded-2xl shadow-md p-4 h-full ${className}`}>
        <div className='flex justify-between items-start gap-3 mb-4'>
            <div>
                <h3 className='text-base font-semibold text-[#1E1E1E]'>{title}</h3>
                {subtitle && <p className='text-xs text-[#667085] mt-0.5'>{subtitle}</p>}
            </div>
            {action}
        </div>
        {children}
    </div>
)

const ConcessionsWaiversTab = () => {
    const [selectedConcession, setSelectedConcession] = useState(null)
    const [detailsOpen, setDetailsOpen] = useState(false)
    const [confirmOpen, setConfirmOpen] = useState(false)
    const [applying, setApplying] = useState(false)
    const { role } = useAuth()
    const canApply = canWriteFinance(role)
    const {
        concessions,
        students,
        feeCategories,
        getStudentSummary,
        applyHrConcessions,
        updateConcession,
        reloadFinance,
    } = useFinance()
    const [actionBusy, setActionBusy] = useState(false)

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
                toast.success(`Applied ${applied} staff-child concession${applied === 1 ? '' : 's'}${skipped ? ` (${skipped} skipped)` : ''}.`)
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

    const liveConcessionRows = concessions.map((item) => {
        const student = students.find((row) => row.id === item.studentId)
        const category = feeCategories.find((row) => row.id === item.feeCategoryId)
        const summary = student ? getStudentSummary(student.id, item.academicYear) : null
        const isPercent = String(item.amountType || '').toUpperCase() === 'PERCENT'
        const percentLabel = `${Number(item.amount) || 0}%`
        const savings = summary?.totalConcession != null
            ? formatCurrency(summary.totalConcession)
            : (isPercent ? percentLabel : formatCurrency(item.amount))
        return {
            id: item.id,
            student: student?.name ?? 'Student',
            studentId: student?.admissionNo ?? item.studentId,
            className: student ? `${student.className}-${student.section}` : '—',
            avatarColor: 'bg-[#515DEF]',
            concessionType: item.type,
            feeHead: category?.name || item.feeCategoryId,
            originalAmount: formatCurrency(summary?.totalFee || 0),
            deduction: isPercent ? percentLabel : formatCurrency(item.amount),
            dedPercent: isPercent ? percentLabel : (summary?.totalFee ? `${Math.round((item.amount / summary.totalFee) * 100)}%` : '—'),
            dedTone: String(item.status || '').toLowerCase() === 'revoked' ? 'danger' : 'success',
            netFee: formatCurrency(summary?.netPayable || 0),
            status: item.status,
            amountType: item.amountType || '',
            rollNumber: student?.rollNo,
            gradeSection: student ? `${student.className} - ${student.section}` : '—',
            policyId: item.id,
            approvalDate: 'Live',
            totalSavings: isPercent ? percentLabel : `-${savings}`,
            documents: [],
        }
    })
    const concessionRows = liveConcessionRows

    const openDetails = (row) => {
        setSelectedConcession(row)
        setDetailsOpen(true)
    }

    const closeDetails = () => {
        if (actionBusy) return
        setDetailsOpen(false)
    }

    const handleConcessionAction = async (row, action) => {
        if (actionBusy || !canApply) return
        setActionBusy(true)
        try {
            const result = await updateConcession({ concessionId: row.id, action })
            if (!result?.success) {
                toast.error(result?.message || `Could not ${action} concession.`)
                return
            }
            toast.success(action === 'revoke' ? 'Concession revoked on fee installments.' : 'Concession renewed on fee installments.')
            const refreshed = (result.state?.data?.concessions || concessions).find((item) => item.id === row.id)
            if (refreshed) {
                const student = students.find((s) => s.id === refreshed.studentId)
                const summary = student ? getStudentSummary(student.id, refreshed.academicYear) : null
                const isPercent = String(refreshed.amountType || '').toUpperCase() === 'PERCENT'
                setSelectedConcession({
                    ...row,
                    status: refreshed.status,
                    amountType: refreshed.amountType,
                    deduction: isPercent ? `${Number(refreshed.amount) || 0}%` : formatCurrency(refreshed.amount),
                    dedPercent: isPercent ? `${Number(refreshed.amount) || 0}%` : row.dedPercent,
                    totalSavings: isPercent ? `${Number(refreshed.amount) || 0}%` : row.totalSavings,
                    netFee: formatCurrency(summary?.netPayable || 0),
                    originalAmount: formatCurrency(summary?.totalFee || 0),
                })
            }
        } finally {
            setActionBusy(false)
        }
    }

    const monthlyTrendOption = useMemo(() => ({
        tooltip: { trigger: 'axis' },
        legend: {
            data: ['Current Year', 'Previous Year'],
            right: 0,
            top: 0,
            textStyle: { color: '#667085', fontSize: 11 },
        },
        grid: { left: 40, right: 16, top: 36, bottom: 32 },
        xAxis: {
            type: 'category',
            data: MONTHLY_CONCESSION_TREND.labels,
            axisLine: { lineStyle: { color: '#E0E0E0' } },
            axisLabel: { color: '#667085', fontSize: 11 },
        },
        yAxis: {
            type: 'value',
            axisLabel: { color: '#667085', fontSize: 11, formatter: (v) => `₹${v}k` },
            splitLine: { lineStyle: { color: '#F2F4F7' } },
        },
        series: [
            {
                name: 'Current Year',
                type: 'line',
                smooth: true,
                data: MONTHLY_CONCESSION_TREND.currentYear,
                areaStyle: { color: 'rgba(81, 93, 239, 0.12)' },
                lineStyle: { color: '#515DEF', width: 2 },
                itemStyle: { color: '#515DEF' },
                symbol: 'circle',
                symbolSize: 6,
            },
            {
                name: 'Previous Year',
                type: 'line',
                smooth: true,
                data: MONTHLY_CONCESSION_TREND.previousYear,
                lineStyle: { color: '#D9D9D9', width: 2, type: 'dashed' },
                itemStyle: { color: '#D9D9D9' },
                symbol: 'circle',
                symbolSize: 5,
            },
        ],
    }), [])

    const distributionOption = useMemo(() => ({
        tooltip: { trigger: 'item', formatter: '{b}: {c}k' },
        series: [{
            type: 'pie',
            radius: ['58%', '78%'],
            center: ['50%', '42%'],
            avoidLabelOverlap: true,
            label: { show: false },
            labelLine: { show: false },
            data: CONCESSION_DISTRIBUTION.map((item) => ({
                value: item.value,
                name: item.name,
                itemStyle: { color: item.color },
            })),
        }],
        graphic: [{
            type: 'text',
            left: 'center',
            top: '32%',
            style: {
                text: '87\nTOTAL',
                textAlign: 'center',
                fill: '#1E1E1E',
                fontSize: 14,
                fontWeight: 700,
                lineHeight: 20,
                fontFamily: 'Inter',
            },
        }],
    }), [])

    return (
        <div className='space-y-6'>
            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4'>
                {CONCESSIONS_SUMMARY.map((card) => {
                    const Icon = SUMMARY_ICONS[card.label] ?? Wallet
                    return (
                        <div key={card.label} className='bg-white rounded-2xl shadow-md p-4'>
                            <div className='flex items-start justify-between gap-2 mb-3'>
                                <div className={`p-2 rounded-xl ${ICON_TONES[card.iconTone]}`}>
                                    <Icon size={18} />
                                </div>
                                {card.trend && (
                                    <span className='inline-flex items-center gap-1 text-xs font-semibold text-[#4CAF50] bg-[#4CAF501A] px-2 py-0.5 rounded-full'>
                                        <TrendingUp size={12} />
                                        {card.trend}
                                    </span>
                                )}
                                {card.badge && (
                                    <span className='text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FF57221A] text-[#FF5722]'>
                                        {card.badge}
                                    </span>
                                )}
                            </div>
                            <p className='text-xs text-[#808080]'>{card.label}</p>
                            <p className='text-xl font-semibold text-[#1E1E1E] mt-1'>{card.value}</p>
                            {card.sub && (
                                <p className={`text-xs mt-1 ${
                                    card.subTone === 'danger' ? 'text-[#FF5722] font-medium' : 'text-[#667085]'
                                }`}>
                                    {card.sub}
                                </p>
                            )}
                        </div>
                    )
                })}
            </div>

            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
                <Panel title='Monthly Concession Trend' className='lg:col-span-2'>
                    <ReactECharts option={monthlyTrendOption} style={{ height: 260 }} opts={{ renderer: 'svg' }} />
                </Panel>

                <Panel title='Concession Distribution'>
                    <ReactECharts option={distributionOption} style={{ height: 180 }} opts={{ renderer: 'svg' }} />
                    <div className='space-y-2 mt-2'>
                        {CONCESSION_DISTRIBUTION.map((item) => (
                            <div key={item.name} className='flex items-center justify-between text-sm'>
                                <div className='flex items-center gap-2 text-[#667085]'>
                                    <span className='size-2.5 rounded-full shrink-0' style={{ backgroundColor: item.color }} />
                                    {item.name}
                                </div>
                                <span className='font-semibold text-[#1E1E1E]'>{item.amount}</span>
                            </div>
                        ))}
                    </div>
                </Panel>
            </div>

            <div className='bg-white rounded-2xl shadow-md p-4'>
                <div className='flex flex-col xl:flex-row xl:items-start xl:justify-between gap-4 mb-4'>
                    <div>
                        <h3 className='text-base font-semibold text-[#1E1E1E]'>Concessions Register</h3>
                        <p className='text-xs text-[#667085] mt-0.5'>
                            Real-time view of all approved and pending fee deductions.
                        </p>
                    </div>
                    <div className='flex flex-wrap items-center gap-3'>
                        {canApply ? (
                            <button
                                type='button'
                                onClick={() => setConfirmOpen(true)}
                                disabled={applying}
                                className='rounded-md bg-[#515DEF] px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer'
                            >
                                Apply HR concessions
                            </button>
                        ) : null}
                        <select className='text-sm border border-[#D9D9D9] rounded-md px-3 py-2 min-w-[130px]'>
                            {CONCESSION_TYPES.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                        <button
                            type='button'
                            onClick={() => reloadFinance?.()}
                            className='size-10 flex items-center justify-center border border-[#D9D9D9] rounded-md text-[#667085] hover:text-[#515DEF] hover:border-[#515DEF] transition-colors cursor-pointer'
                            aria-label='Refresh register'
                        >
                            <RefreshCw size={16} />
                        </button>
                    </div>
                </div>

                <div className='relative overflow-x-auto'>
                    <table className='w-full text-sm text-left'>
                        <thead className='text-xs bg-[#EDEEF5] whitespace-nowrap rounded-lg'>
                            <tr>
                                <th className={`${thClass} rounded-s-lg`}>Student Details</th>
                                <th className={thClass}>Concession Type</th>
                                <th className={thClass}>Fee Head</th>
                                <th className={thClass}>Original Amt</th>
                                <th className={thClass}>Ded %</th>
                                <th className={thClass}>Net Fee</th>
                                <th className={thClass}>Status</th>
                                <th className={`${thClass} rounded-e-lg`}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {concessionRows.map((row) => (
                                <tr key={row.id} className='border-b border-[#f2f4f7] hover:bg-[#f2f4f7]'>
                                    <td className={`${tdClass} rounded-s-lg`}>
                                        <div className='flex items-center gap-3'>
                                            <div className={`size-9 rounded-full ${row.avatarColor} text-white text-xs font-semibold flex items-center justify-center shrink-0 overflow-hidden`}>
                                                {row.student.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                                            </div>
                                            <div>
                                                <p className='font-medium text-[#1E1E1E]'>{row.student}</p>
                                                <p className='text-xs'>{row.studentId} · {row.className}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className={tdClass}>{row.concessionType}</td>
                                    <td className={tdClass}>{row.feeHead}</td>
                                    <td className={tdClass}>
                                        <p className='font-medium text-[#1E1E1E]'>{row.originalAmount}</p>
                                        <p className='text-xs text-[#FF5722]'>-{row.deduction}</p>
                                    </td>
                                    <td className={tdClass}>
                                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${concessionDedBadgeColor[row.dedTone]}`}>
                                            {row.dedPercent}
                                        </span>
                                    </td>
                                    <td className={`${tdClass} font-semibold text-[#1E1E1E]`}>{row.netFee}</td>
                                    <td className={tdClass}>
                                        <span className={`px-2 py-1 rounded-lg text-xs font-semibold ${concessionStatusBadgeColor[row.status]}`}>
                                            {row.status}
                                        </span>
                                    </td>
                                    <td className={`${tdClass} rounded-e-lg`}>
                                        <div className='flex flex-wrap items-center gap-2'>
                                            <button
                                                type='button'
                                                onClick={() => openDetails(row)}
                                                className='inline-flex items-center gap-1 rounded-md border border-[#D9D9D9] px-2.5 py-1.5 text-xs font-semibold text-[#515DEF] hover:bg-[#EDEEF5] cursor-pointer'
                                            >
                                                <Eye size={14} /> View
                                            </button>
                                            {canApply ? (
                                                <>
                                                    <button
                                                        type='button'
                                                        disabled={actionBusy}
                                                        onClick={() => handleConcessionAction(row, 'renew')}
                                                        className='rounded-md bg-[#515DEF] px-2.5 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer'
                                                    >
                                                        Renew
                                                    </button>
                                                    <button
                                                        type='button'
                                                        disabled={actionBusy || String(row.status || '').toLowerCase() === 'revoked'}
                                                        onClick={() => handleConcessionAction(row, 'revoke')}
                                                        className='rounded-md border border-[#FF5722] px-2.5 py-1.5 text-xs font-semibold text-[#FF5722] hover:bg-[#FF57220D] disabled:opacity-50 cursor-pointer'
                                                    >
                                                        Revoke
                                                    </button>
                                                </>
                                            ) : null}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4 pt-2'>
                    <p className='text-sm text-[#667085]'>
                        {concessionRows.length
                            ? `Showing ${concessionRows.length} live concession${concessionRows.length === 1 ? '' : 's'}`
                            : 'No live concessions yet. Apply approved HR staff-child concessions or create fee waivers.'}
                    </p>
                </div>
            </div>

            <ConcessionDetailsOffcanvas
                isOpen={detailsOpen}
                onClose={closeDetails}
                concession={selectedConcession}
                canManage={canApply}
                busy={actionBusy}
                onRevoke={(row) => handleConcessionAction(row, 'revoke')}
                onRenew={(row) => handleConcessionAction(row, 'renew')}
            />

            <ConfirmAction
                open={confirmOpen}
                onClose={() => (!applying ? setConfirmOpen(false) : undefined)}
                onConfirm={handleApplyHrConcessions}
                title='Apply HR staff-child concessions?'
                description='Approved HR concessions will update matching student fee installments. Unmatched rows are skipped.'
                confirmLabel={applying ? 'Applying…' : 'Apply now'}
                busy={applying}
            />
        </div>
    )
}

export default ConcessionsWaiversTab
