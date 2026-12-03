import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactEChartsComponent from 'echarts-for-react'
import {
    Calendar,
    CheckCircle2,
    Clock,
    FileText,
    Filter,
    GraduationCap,
    Plus,
    RotateCcw,
    ShieldCheck,
    UserCheck,
    UserPlus,
    Users,
} from 'lucide-react'
import { listAdmissionsApi, listEnquiriesApi } from '../../../services/admissionsApi'
import { hydrateAllGatePassesFromApi } from '../../SuperAdmin/GatePass/gatePassData'

// Robust component unwrapper for modern ESM / React 19 bundlers
const EChartsWrapper = typeof ReactEChartsComponent === 'function'
    ? ReactEChartsComponent
    : (ReactEChartsComponent?.default || ReactEChartsComponent)

const SafeChart = ({ option, style, className }) => {
    try {
        const Component = EChartsWrapper
        if (Component && typeof Component === 'function') {
            return <Component option={option} style={style} className={className} opts={{ renderer: 'svg' }} />
        }
    } catch {
        /* fallback below */
    }
    return (
        <div style={style} className={`flex items-center justify-center bg-slate-50 text-[11px] text-slate-400 rounded-lg ${className || ''}`}>
            Chart unavailable
        </div>
    )
}

const PALETTE = ['#3B5CEB', '#6085FF', '#8EA7FA', '#BAC8FC', '#DCE4FD', '#E0E7FF']

const pad = (n) => String(n).padStart(2, '0')
const toIso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
const defaultRange = () => {
    const now = new Date()
    return { from: toIso(new Date(now.getFullYear(), now.getMonth(), 1)), to: toIso(now) }
}
const dayOf = (row) => String(row?.enquiryDate || row?.createdAt || '').slice(0, 10)
const labelDate = (iso) => {
    if (!iso) return '—'
    const d = new Date(`${iso.slice(0, 10)}T00:00:00`)
    return Number.isNaN(d.getTime())
        ? iso
        : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
const labelDateTime = (value) => {
    const d = new Date(value)
    if (!value || Number.isNaN(d.getTime())) return '—'
    return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

const Empty = ({ children }) => (
    <div className="flex items-center justify-center h-[150px] text-[11px] text-gray-400 text-center px-3">{children}</div>
)

/** Front Office overview built only from server records (enquiries, admissions, gate passes). */
const Dashboard = () => {
    const navigate = useNavigate()
    const [range, setRange] = useState(defaultRange)
    const [applied, setApplied] = useState(defaultRange)
    const [trendTimeframe, setTrendTimeframe] = useState('Weekly')
    const [enquiries, setEnquiries] = useState([])
    const [admissions, setAdmissions] = useState([])
    const [gatePasses, setGatePasses] = useState([])
    const [loading, setLoading] = useState(true)
    const [problems, setProblems] = useState([])

    const load = useCallback(async () => {
        setLoading(true)
        const [enq, adm, gp] = await Promise.allSettled([
            listEnquiriesApi(),
            listAdmissionsApi(),
            hydrateAllGatePassesFromApi(),
        ])
        const issues = []
        if (enq.status === 'fulfilled') setEnquiries(enq.value); else { setEnquiries([]); issues.push('enquiries') }
        if (adm.status === 'fulfilled') setAdmissions(adm.value); else { setAdmissions([]); issues.push('admissions') }
        if (gp.status === 'fulfilled') setGatePasses(gp.value); else { setGatePasses([]); issues.push('gate passes') }
        setProblems(issues)
        setLoading(false)
    }, [])

    useEffect(() => {
        load()
    }, [load])

    const inRange = useMemo(
        () => enquiries.filter((row) => {
            const day = dayOf(row)
            return day && day >= applied.from && day <= applied.to
        }),
        [enquiries, applied],
    )

    const todayIso = toIso(new Date())
    const followUps = useMemo(
        () => enquiries
            .filter((row) => row.status === 'Active' && row.nextFollowUpDate)
            .sort((a, b) => String(a.nextFollowUpDate).localeCompare(String(b.nextFollowUpDate))),
        [enquiries],
    )
    const followUpsDue = followUps.filter((row) => row.nextFollowUpDate <= todayIso).length
    const pendingAdmissions = admissions.filter((row) => row.status !== 'Enrolled').length
    const enrolled = admissions.filter((row) => row.status === 'Enrolled').length

    const sourceCounts = useMemo(() => {
        const map = new Map()
        inRange.forEach((row) => {
            const key = String(row.source || '').trim() || 'Not specified'
            map.set(key, (map.get(key) || 0) + 1)
        })
        return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
    }, [inRange])

    const gatePassCounts = useMemo(() => {
        const map = new Map()
        gatePasses.forEach((row) => {
            const key = String(row.status || 'Unknown')
            map.set(key, (map.get(key) || 0) + 1)
        })
        return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
    }, [gatePasses])

    const trend = useMemo(() => {
        const end = new Date(`${applied.to}T00:00:00`)
        const buckets = []
        if (trendTimeframe === 'Weekly') {
            for (let i = 7; i >= 0; i -= 1) {
                const stop = new Date(end)
                stop.setDate(end.getDate() - i * 7)
                const start = new Date(stop)
                start.setDate(stop.getDate() - 6)
                buckets.push({ label: stop.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), from: toIso(start), to: toIso(stop) })
            }
        } else {
            for (let i = 5; i >= 0; i -= 1) {
                const first = new Date(end.getFullYear(), end.getMonth() - i, 1)
                const last = new Date(end.getFullYear(), end.getMonth() - i + 1, 0)
                buckets.push({ label: first.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }), from: toIso(first), to: toIso(last) })
            }
        }
        return buckets.map((bucket) => ({
            label: bucket.label,
            count: enquiries.filter((row) => {
                const day = dayOf(row)
                return day && day >= bucket.from && day <= bucket.to
            }).length,
        }))
    }, [enquiries, applied, trendTimeframe])

    const trendOption = useMemo(() => ({
        tooltip: { trigger: 'axis', backgroundColor: '#1E293B', textStyle: { color: '#FFFFFF', fontSize: 11 }, borderWidth: 0 },
        grid: { top: 22, bottom: 24, left: 28, right: 12, containLabel: false },
        xAxis: { type: 'category', data: trend.map((t) => t.label), axisLine: { lineStyle: { color: '#E2E8F0' } }, axisLabel: { color: '#64748B', fontSize: 9 }, axisTick: { show: false } },
        yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#F1F5F9' } }, axisLabel: { color: '#94A3B8', fontSize: 9 } },
        series: [{
            data: trend.map((t) => t.count),
            type: 'line',
            symbolSize: 5,
            itemStyle: { color: '#3B5CEB', borderColor: '#FFFFFF', borderWidth: 2 },
            lineStyle: { color: '#3B5CEB', width: 2.2 },
            label: { show: true, position: 'top', color: '#1E293B', fontWeight: 600, fontSize: 10 },
        }],
    }), [trend])

    const donut = (data, centerLabel) => ({
        tooltip: { trigger: 'item', formatter: '{b}: <b>{c}</b> ({d}%)', backgroundColor: '#1E293B', textStyle: { color: '#FFFFFF', fontSize: 11 } },
        series: [{
            type: 'pie',
            radius: ['52%', '78%'],
            center: ['50%', '50%'],
            itemStyle: { borderRadius: 3, borderColor: '#fff', borderWidth: 2 },
            label: {
                show: true,
                position: 'center',
                formatter: `{count|${data.reduce((sum, d) => sum + d.value, 0)}}\n{text|${centerLabel}}`,
                rich: { count: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', lineHeight: 18 }, text: { fontSize: 10, color: '#64748B', lineHeight: 13 } },
            },
            labelLine: { show: false },
            data: data.map((d, i) => ({ value: d.value, name: d.name, itemStyle: { color: PALETTE[i % PALETTE.length] } })),
        }],
    })
    const sourceOption = useMemo(() => donut(sourceCounts, 'Enquiries'), [sourceCounts])
    const gatePassOption = useMemo(() => donut(gatePassCounts, 'Passes'), [gatePassCounts])

    const activity = useMemo(() => {
        const items = [
            ...enquiries.map((row) => ({
                at: row.createdAt || row.enquiryDate, title: 'New enquiry registered',
                detail: `${row.name || 'Enquiry'}${row.className ? ` - ${row.className}` : ''}`, tag: 'Enquiry', icon: UserPlus, tone: 'bg-blue-50 text-blue-600', pill: 'bg-blue-50 text-blue-700',
            })),
            ...admissions.map((row) => ({
                at: row.createdAt, title: row.status === 'Enrolled' ? 'Admission enrolled' : 'Admission created',
                detail: `${[row.firstName, row.lastName].filter(Boolean).join(' ') || row.admissionNumber}${row.className ? ` - ${row.className}` : ''}`, tag: 'Admission', icon: FileText, tone: 'bg-amber-50 text-amber-600', pill: 'bg-amber-50 text-amber-700',
            })),
            ...gatePasses.map((row) => ({
                at: row.createdAt || row.date, title: 'Gate pass issued',
                detail: `${row.passCategory} - ${row.subjectName}`, tag: 'Gate Pass', icon: ShieldCheck, tone: 'bg-emerald-50 text-emerald-600', pill: 'bg-emerald-50 text-emerald-700',
            })),
        ]
        return items.filter((item) => item.at).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 5)
    }, [enquiries, admissions, gatePasses])

    const reset = () => {
        const next = defaultRange()
        setRange(next)
        setApplied(next)
    }

    const cards = [
        { label: 'Enquiries in range', value: inRange.length, note: `${enquiries.length} in total`, Icon: Users },
        { label: 'Follow-ups due', value: followUpsDue, note: `${followUps.length} scheduled`, Icon: UserCheck },
        { label: 'Admissions pending enrolment', value: pendingAdmissions, note: `${enrolled} enrolled`, Icon: FileText },
        { label: 'Gate passes', value: gatePasses.length, note: 'Student, hostel and material', Icon: ShieldCheck },
    ]

    return (
        <div className="space-y-6 pb-12">
            {/* Filter bar */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3.5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-white">
                        <GraduationCap className="w-4 h-4 text-gray-500 shrink-0" />
                        <div className="flex flex-col">
                            <span className="text-[10px] text-gray-400 font-medium leading-none">Enquiry date from</span>
                            <input type="date" value={range.from} max={range.to} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} className="text-xs font-semibold text-gray-800 bg-transparent outline-none pt-0.5" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2.5 border border-gray-200 rounded-lg px-3 py-2 bg-white">
                        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="flex flex-col">
                            <span className="text-[10px] text-gray-400 font-medium leading-none">to</span>
                            <input type="date" value={range.to} min={range.from} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} className="text-xs font-semibold text-gray-800 bg-transparent outline-none pt-0.5" />
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={() => range.from && range.to && setApplied(range)} className="bg-[#3B5CEB] hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer">
                        <Filter className="w-3.5 h-3.5" />
                        <span>Apply</span>
                    </button>
                    <button type="button" onClick={reset} className="border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer">
                        <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                        <span>Reset</span>
                    </button>
                </div>
            </div>

            {/* Title and quick actions */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Front Office Overview</h1>
                    <p className="text-sm text-gray-500 mt-1">Enquiries, admissions and gate pass activity from your school records.</p>
                    {problems.length > 0 && (
                        <p className="text-xs text-[#B54708] mt-1">Could not load: {problems.join(', ')}.</p>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <button type="button" onClick={() => navigate('/front-office/admission-enquiry/add')} className="bg-[#3B5CEB] hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer whitespace-nowrap">
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                        <span>Register Enquiry</span>
                    </button>
                    <button type="button" onClick={() => navigate('/front-office/visitors')} className="bg-white border border-[#3B5CEB] text-[#3B5CEB] hover:bg-blue-50 text-xs font-semibold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap">
                        <Users className="w-4 h-4" />
                        <span>Check In Visitor</span>
                    </button>
                    <button type="button" onClick={() => navigate('/front-office/add-gate-pass')} className="bg-white border border-[#3B5CEB] text-[#3B5CEB] hover:bg-blue-50 text-xs font-semibold px-3.5 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Issue Gate Pass</span>
                    </button>
                </div>
            </div>

            {/* Metric cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {cards.map((card) => {
                    const { label, value, note } = card
                    return (
                    <div key={label} className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#3B5CEB] mb-2.5">
                            {React.createElement(card.Icon, { className: 'w-5 h-5' })}
                        </div>
                        <span className="text-xs font-medium text-gray-500">{label}</span>
                        <div className="text-2xl font-bold text-gray-900 mt-0.5" data-testid={`fo-card-${label}`}>{loading ? '…' : value}</div>
                        <div className="mt-1 text-[11px] text-gray-400">{loading ? '' : note}</div>
                    </div>
                    )
                })}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="text-xs font-bold text-gray-800">Enquiry Trend</h3>
                        <select value={trendTimeframe} onChange={(e) => setTrendTimeframe(e.target.value)} className="text-[11px] font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded px-1.5 py-0.5 outline-none cursor-pointer shrink-0">
                            <option value="Weekly">Weekly</option>
                            <option value="Monthly">Monthly</option>
                        </select>
                    </div>
                    {enquiries.length === 0 ? <Empty>No enquiries recorded yet.</Empty> : <SafeChart option={trendOption} style={{ height: 150, width: '100%' }} />}
                    <div className="flex items-center justify-between pt-1.5 border-t border-gray-50 text-[11px] text-gray-500">
                        <span>In selected range</span>
                        <span className="font-bold text-gray-900">{inRange.length} enquiries</span>
                    </div>
                </div>

                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col justify-between">
                    <h3 className="text-xs font-bold text-gray-800 mb-2">Enquiry Source</h3>
                    {sourceCounts.length === 0 ? <Empty>No enquiries in the selected range.</Empty> : (
                        <div className="flex items-center justify-between gap-1">
                            <div className="w-[115px] h-[150px] shrink-0">
                                <SafeChart option={sourceOption} style={{ height: 150, width: '100%' }} />
                            </div>
                            <div className="flex-1 flex flex-col gap-1.5 pl-1">
                                {sourceCounts.map((item, i) => (
                                    <div key={item.name} className="flex items-center justify-between gap-1 text-[11px]">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                                            <span className="text-gray-600 truncate">{item.name}</span>
                                        </div>
                                        <span className="font-bold text-gray-900 shrink-0">{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="pt-1.5 border-t border-gray-50 text-[10px] text-gray-400 text-center">By enquiry source, selected range</div>
                </div>

                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex flex-col justify-between">
                    <h3 className="text-xs font-bold text-gray-800 mb-2">Gate Pass Status</h3>
                    {gatePassCounts.length === 0 ? <Empty>No gate passes recorded yet.</Empty> : (
                        <div className="flex items-center justify-between gap-1">
                            <div className="w-[115px] h-[150px] shrink-0">
                                <SafeChart option={gatePassOption} style={{ height: 150, width: '100%' }} />
                            </div>
                            <div className="flex-1 flex flex-col gap-2 pl-1">
                                {gatePassCounts.map((item, i) => (
                                    <div key={item.name} className="flex items-center justify-between gap-1 text-[11px]">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                                            <span className="text-gray-600 truncate">{item.name}</span>
                                        </div>
                                        <span className="font-bold text-gray-900 shrink-0">{item.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="pt-1.5 border-t border-gray-50 text-[10px] text-gray-400 text-center">All gate passes</div>
                </div>
            </div>

            {/* Recent activity and follow-ups */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-blue-600" />
                            <h3 className="text-sm font-bold text-gray-900">Recent Activity</h3>
                        </div>
                        <button type="button" onClick={() => navigate('/front-office/admission-enquiry')} className="text-xs font-semibold text-[#3B5CEB] hover:underline cursor-pointer">View All</button>
                    </div>
                    <div className="mt-4 space-y-4">
                        {!loading && activity.length === 0 && <p className="text-xs text-gray-400">No activity recorded yet.</p>}
                        {activity.map((item, index) => {
                            const Icon = item.icon
                            return (
                                <div key={`${item.tag}-${index}`} className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="w-2 h-2 rounded-full bg-blue-600 mt-2 shrink-0" />
                                        <span className="text-xs text-gray-400 w-24 shrink-0 pt-0.5 whitespace-nowrap">{labelDateTime(item.at)}</span>
                                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.tone}`}>
                                            <Icon className="w-3.5 h-3.5" />
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="text-xs font-semibold text-gray-800 truncate">{item.title}</h4>
                                            <p className="text-[11px] text-gray-500 truncate">{item.detail}</p>
                                        </div>
                                    </div>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${item.pill}`}>{item.tag}</span>
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm">
                    <div className="flex items-center justify-between pb-3.5 border-b border-gray-100">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-blue-600" />
                            <h3 className="text-sm font-bold text-gray-900">Follow-up List</h3>
                        </div>
                        <button type="button" onClick={() => navigate('/front-office/admission-enquiry')} className="text-xs font-semibold text-[#3B5CEB] hover:underline cursor-pointer">View All</button>
                    </div>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="border-b border-gray-100 text-[11px] font-medium text-gray-400 whitespace-nowrap">
                                    <th className="pb-2.5 font-medium pr-3">Enquiry ID</th>
                                    <th className="pb-2.5 font-medium pr-3">Name</th>
                                    <th className="pb-2.5 font-medium pr-3">Grade (Interested)</th>
                                    <th className="pb-2.5 font-medium pr-3">Next Follow-up</th>
                                    <th className="pb-2.5 font-medium text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50 text-xs whitespace-nowrap">
                                {!loading && followUps.length === 0 && (
                                    <tr><td colSpan={5} className="py-3 text-gray-400">No follow-ups scheduled.</td></tr>
                                )}
                                {followUps.slice(0, 5).map((row) => (
                                    <tr key={row.id}>
                                        <td className="py-2.5 font-medium text-gray-700 pr-3">{row.enquiryCode}</td>
                                        <td className="py-2.5 font-semibold text-gray-900 pr-3">{row.name}</td>
                                        <td className="py-2.5 text-gray-600 pr-3">{row.className || '—'}</td>
                                        <td className="py-2.5 text-gray-500 pr-3">{labelDate(row.nextFollowUpDate)}</td>
                                        <td className="py-2.5 text-right">
                                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${row.nextFollowUpDate <= todayIso ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                                {row.nextFollowUpDate <= todayIso ? 'Due' : 'Scheduled'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
