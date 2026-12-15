import React, { useState } from 'react'
import {
    EnterpriseKpiCard,
    EnterpriseTrendChart,
    HierarchyFilterBar
} from '../../../Common/ui'
import {
    FileCheck,
    ShieldCheck,
    ArrowRight
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import BiometricDashboardPanel from '../../../Common/Attendance/BiometricDashboardPanel'

const EMPTY_TREND = [0, 0, 0, 0, 0, 0, 0]

const Dashboard = () => {
    const [filterState, setFilterState] = useState({
        campus: 'All Campuses',
        department: 'All Departments',
        team: 'All Teams / Wings',
        period: 'Academic Year 2026-27',
    })
    void filterState

    return (
        <div className='space-y-6 pb-6 font-inter'>
            <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                <div>
                    <div className='flex items-center gap-2'>
                        <h1 className='text-2xl font-bold tracking-tight text-slate-900'>
                            Managing Director Command Center
                        </h1>
                        <span className='rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100'>
                            Supreme Oversight
                        </span>
                    </div>
                    <p className='mt-1 text-xs text-slate-500'>
                        Institutional pulse across Academics, Operations, HR, Finance, and Quality Audit.
                        KPI tiles stay empty until campus collections hydrate — invented campus figures are not shown.
                    </p>
                </div>
            </div>

            <HierarchyFilterBar
                onFilterChange={setFilterState}
                showCampus={true}
                showDepartment={true}
                showTeam={true}
            />

            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4'>
                <EnterpriseKpiCard
                    title='Total Enrolled Students'
                    value='—'
                    change='Awaiting student master'
                    isPositive={true}
                    context='Not invented — load from student database when connected'
                />
                <EnterpriseKpiCard
                    title='Faculty & Staff Strength'
                    value='—'
                    change='Awaiting HR store'
                    isPositive={true}
                    context='Use HR / biometric panels for live workforce counts'
                />
                <EnterpriseKpiCard
                    title='Average Daily Attendance'
                    value='—'
                    change='See biometric panel'
                    isPositive={true}
                    context='Final marks stay on attendance sync — not invented here'
                />
                <EnterpriseKpiCard
                    title='Annual Fee Realization'
                    value='—'
                    change='Awaiting finance collections'
                    isPositive={true}
                    context='Fee realization comes from finance APIs — not demo ₹ Cr figures'
                />
            </div>

            <BiometricDashboardPanel
                audience='director'
                title='Institutional biometric summary'
                biometricPath='/director/attendance/biometric'
                mappingPath='/director/biometric-mapping'
            />

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
                <div className='lg:col-span-2'>
                    <EnterpriseTrendChart
                        tabs={['Institutional Revenue', 'Operating Surplus', 'Capital Deployment']}
                        categories={['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
                        dataByTab={{
                            'Institutional Revenue': { current: EMPTY_TREND, previous: EMPTY_TREND },
                            'Operating Surplus': { current: EMPTY_TREND, previous: EMPTY_TREND },
                            'Capital Deployment': { current: EMPTY_TREND, previous: EMPTY_TREND },
                        }}
                        height={280}
                    />
                    <p className='mt-2 text-[11px] text-slate-500'>
                        Finance trend series stay at zero until fee / ledger collections are wired for this role.
                    </p>
                </div>

                <div className='lg:col-span-1'>
                    <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs h-full'>
                        <h3 className='text-sm font-semibold tracking-tight text-slate-900 mb-3'>
                            Pillar Compliance & SLA Scores
                        </h3>
                        <p className='text-xs text-slate-500'>
                            Compliance scores appear when audit ATR collections hydrate. Invented pillar % scores are not shown.
                        </p>
                    </div>
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <h3 className='text-sm font-semibold tracking-tight text-slate-900 mb-3'>
                        Campus Enrollment by Grade Wings
                    </h3>
                    <p className='text-xs text-slate-500'>
                        Enrollment bars stay empty until student wing counts are available from the student master.
                    </p>
                </div>

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <h3 className='text-sm font-semibold tracking-tight text-slate-900 mb-3'>
                        Institutional Expenditure Allocation
                    </h3>
                    <p className='text-xs text-slate-500'>
                        Expenditure mix loads from finance ledgers — demo % shares are not shown.
                    </p>
                </div>
            </div>

            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <FileCheck size={16} className='text-blue-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Executive Capex Approvals (&gt; ₹10,000)</h3>
                        </div>
                        <span className='rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700'>
                            MD Threshold
                        </span>
                    </div>

                    <div className='rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center'>
                        <p className='text-sm font-semibold text-slate-800'>No pending capex approvals</p>
                        <p className='mt-1 text-xs text-slate-500'>
                            High-value requests will list here from finance approval queues when connected.
                        </p>
                        <NavLink to='/director/request-approvals' className='mt-3 inline-flex text-xs font-semibold text-blue-600 hover:underline'>
                            Open request approvals
                        </NavLink>
                    </div>
                </div>

                <div className='rounded-[1.25rem] border border-slate-200/80 bg-white p-5 shadow-xs'>
                    <div className='flex items-center justify-between border-b border-slate-100 pb-3 mb-3'>
                        <div className='flex items-center gap-2'>
                            <ShieldCheck size={16} className='text-emerald-600' />
                            <h3 className='text-sm font-semibold text-slate-900'>Quality Audit ATR Clearance Health</h3>
                        </div>
                        <NavLink to='/joint-director-audit/dashboard' className='text-xs font-semibold text-blue-600 hover:underline'>
                            Audit Portal
                        </NavLink>
                    </div>

                    <div className='space-y-3 text-xs'>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/60 p-3'>
                            <p className='font-semibold text-slate-800'>ATR compliance</p>
                            <p className='text-slate-500 mt-0.5'>
                                No invented RCA % — open the audit portal for live non-conformance and ATR status.
                            </p>
                        </div>
                        <div className='rounded-xl border border-slate-100 bg-slate-50/60 p-3 flex items-center justify-between gap-3'>
                            <div>
                                <p className='font-semibold text-slate-800'>Super Admin System Audit Trail</p>
                                <p className='text-slate-500 mt-0.5'>Immutable ledger of sessions, exports, and unlock events.</p>
                            </div>
                            <NavLink to='/super-admin/audit-logs' className='inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 font-semibold text-blue-700 hover:bg-blue-100 shrink-0'>
                                Inspect Logs <ArrowRight size={12} />
                            </NavLink>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
