import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Bus,
    Navigation,
    MapPin,
    Users,
    Fuel,
    Wrench,
    CheckCircle2,
    AlertTriangle,
    Gauge,
    ChevronRight,
    Phone,
    Activity,
    Play,
    Square,
    Radio,
    UserCheck,
} from 'lucide-react'
import { IntegrationNotice } from '../../../Common/ui'
import { isApiAuthEnabled } from '../../../services/apiClient'
import useProtrackLive from '../../../Common/Transport/useProtrackLive'
import LiveBusMap from '../../../Common/Transport/LiveBusMap'
import { formatGpsTime } from '../../../services/protrackApi'

const Dashboard = () => {
    const apiMode = isApiAuthEnabled()
    const live = useProtrackLive({ mode: 'driver', enabled: apiMode })
    const [isDutyActive, setIsDutyActive] = useState(false)
    const [dutyMessage, setDutyMessage] = useState('No active trip assigned. Vehicle GPS uses the assigned ProTrack device, not the driver phone.')
    const stops = []
    const currentStudents = []
    const currentStopIdx = 0
    const speed = live.vehicle?.speed
    const totalBoarded = 0
    const totalExpected = 0
    const boardingPct = 0

    const handleToggleDuty = () => {
        if (isDutyActive) {
            setIsDutyActive(false)
            setDutyMessage('Duty stopped. No live trip telemetry is connected.')
        } else {
            setIsDutyActive(true)
            setDutyMessage('Duty marked active locally. Vehicle GPS is read from the assigned ProTrack device. Fuel and stop manifests remain separate.')
        }
    }

    return (
        <div className="space-y-6 pb-12">
            {apiMode && (
                <IntegrationNotice
                    state={live.state === 'live' ? 'connected' : live.error ? 'failed' : 'disconnected'}
                    title={live.assigned === false ? 'No assigned vehicle GPS' : 'Driver vehicle GPS'}
                    description={
                        live.error
                        || (live.assigned === false
                            ? 'No vehicle is assigned to this driver, so GPS stays off.'
                            : `GPS ${live.state || 'waiting'}. Last update: ${formatGpsTime(live.vehicle?.gpstime)}. Fuel and stop manifests are separate from GPS.`)
                    }
                />
            )}

            {apiMode && live.assigned && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                    <LiveBusMap
                        vehicle={live.vehicle}
                        livePosition={live.livePosition}
                        routeName="Assigned vehicle"
                        vehicleNumber={live.vehicle?.vehicleNumber}
                        driverName=""
                        busLabel={live.vehicle?.vehicleNumber}
                        state={live.state}
                        stale={live.stale}
                        loading={live.loading}
                        error={live.error}
                    />
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="p-2 rounded-xl bg-indigo-50 text-[#515DEF]">
                                <Bus className="w-6 h-6" />
                            </span>
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="text-xl font-bold text-slate-800">Driver Live Operational Dashboard</h1>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                                        {live.vehicle?.vehicleNumber || 'No assigned vehicle'}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-[#515DEF] border border-indigo-100">
                                        No active route
                                    </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Assigned Driver: <strong className="text-slate-700">—</strong> · Attendant: <strong className="text-slate-700">—</strong> · Shift: <strong className="text-slate-700">—</strong>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="text-right hidden sm:block">
                            <div className="text-xs text-slate-400 font-medium">GPS Tracking</div>
                            <div className="text-xs font-bold text-slate-500 flex items-center justify-end gap-1">
                                <Radio className="w-3.5 h-3.5" /> {live.state === 'live' ? 'Online' : (live.state || 'Offline')}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleToggleDuty}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition-all shadow-sm ${
                                isDutyActive
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                        >
                            {isDutyActive ? (
                                <>
                                    <Square className="w-4 h-4 fill-current" />
                                    End Duty / Park
                                </>
                            ) : (
                                <>
                                    <Play className="w-4 h-4 fill-current" />
                                    Start Trip / On Duty
                                </>
                            )}
                        </button>
                    </div>
                </div>

                <div className={`mt-4 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between border ${
                    isDutyActive ? 'bg-indigo-50/70 border-indigo-100 text-indigo-900' : 'bg-slate-100 border-slate-200 text-slate-700'
                }`}>
                    <div className="flex items-center gap-2">
                        <Activity className={`w-4 h-4 ${isDutyActive ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <span><strong>Operational Status:</strong> {dutyMessage}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                        Today: {new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Location</span>
                        <span className="p-2 rounded-xl bg-blue-50 text-blue-600">
                            <Navigation className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <div className="text-sm font-bold text-slate-800 line-clamp-1">No stop assigned</div>
                        <div className="text-xs text-blue-600 font-medium mt-0.5">0 of 0 stops</div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                        <span>Speed: <strong className="text-slate-700">{speed != null ? `${speed} km/h` : 'Unavailable'}</strong></span>
                        <span>ETA: <strong className="text-slate-700">ETA unavailable</strong></span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Student Boarding</span>
                        <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                            <Users className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <div className="text-2xl font-black text-slate-800">
                            {totalBoarded} <span className="text-xs font-normal text-slate-500">/ {totalExpected} Boarded</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                            <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${boardingPct}%` }} />
                        </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                        <span>Pending: <strong className="text-amber-600">0</strong></span>
                        <Link to="/driver/attendance-management/student-attendance" className="text-[#515DEF] font-semibold hover:underline">
                            Full Register →
                        </Link>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Vehicle Health</span>
                        <span className="p-2 rounded-xl bg-purple-50 text-purple-600">
                            <Gauge className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <div className="text-lg font-bold text-slate-800 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-slate-400" /> Not available
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                            Odometer: <strong className="text-slate-700">—</strong>
                        </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                        <span>Tire: <strong className="text-slate-700">—</strong></span>
                        <span>Battery: <strong className="text-slate-700">—</strong></span>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Fuel Level</span>
                        <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                            <Fuel className="w-4 h-4" />
                        </span>
                    </div>
                    <div className="mt-2">
                        <div className="text-2xl font-black text-slate-800">
                            — <span className="text-xs font-normal text-slate-500">no sensor feed</span>
                        </div>
                        <div className="text-xs text-slate-500 font-medium mt-0.5">
                            Range unavailable
                        </div>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                        <span>Voucher: <strong className="text-slate-600">None</strong></span>
                        <Link to="/driver/fuel-request" className="text-[#515DEF] font-semibold hover:underline">
                            Fuel History →
                        </Link>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-[#515DEF]" />
                                    Live Route Stops &amp; Progress
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    No live route feed — stop timeline stays empty.
                                </p>
                            </div>
                        </div>

                        <div className="mt-5 py-10 text-center text-sm text-slate-500">
                            {stops.length === 0
                                ? 'No stops to display until a duty route is assigned from transport operations.'
                                : null}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div>
                                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                                    <UserCheck className="w-4 h-4 text-emerald-600" />
                                    Boarding Quick-Check
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    Passenger manifest requires live attendance feed.
                                </p>
                            </div>
                            <Link
                                to="/driver/attendance-management/student-attendance"
                                className="text-xs font-bold text-[#515DEF] hover:underline flex items-center gap-1"
                            >
                                Open Full Attendance <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        <div className="mt-4 py-8 text-center text-sm text-slate-500">
                            {currentStudents.length === 0 && currentStopIdx === 0
                                ? 'No students listed for the current stop.'
                                : null}
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-slate-400" />
                                Pre-Trip Vehicle Inspection
                            </h2>
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                Not logged
                            </span>
                        </div>

                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                                <strong className="font-bold">No inspection telemetry</strong>
                                <p className="text-[11px] text-amber-800 mt-0.5">
                                    Log a vehicle health check when the maintenance form is available for this duty.
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/driver/vehicle-management/vehicle-health-status/add"
                            className="w-full py-2 px-3 rounded-xl border border-indigo-200 bg-indigo-50/50 hover:bg-indigo-100/60 text-[#515DEF] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                            <Wrench className="w-3.5 h-3.5" /> Log Vehicle Health Check
                        </Link>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                                <Fuel className="w-4 h-4 text-amber-600" />
                                Fuel Log &amp; Requisitions
                            </h2>
                            <Link to="/driver/fuel-request" className="text-xs font-semibold text-[#515DEF] hover:underline">
                                View All
                            </Link>
                        </div>

                        <p className="text-xs text-slate-500 py-2">No fuel vouchers loaded for this driver session.</p>

                        <Link
                            to="/driver/fuel-request/add"
                            className="w-full py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        >
                            <Fuel className="w-3.5 h-3.5" /> Raise Fuel Voucher
                        </Link>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-3">
                        <h2 className="text-sm font-bold text-slate-800">Quick Operations Shortcuts</h2>
                        <div className="grid grid-cols-1 gap-2 text-xs">
                            <Link
                                to="/driver/my-route/route-stops"
                                className="p-2.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 flex items-center justify-between transition-colors group"
                            >
                                <span className="font-medium text-slate-700 group-hover:text-indigo-600">
                                    View Full Route Stops &amp; Timetable
                                </span>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                            </Link>
                            <Link
                                to="/driver/vehicle-management/vehicle-details"
                                className="p-2.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 flex items-center justify-between transition-colors group"
                            >
                                <span className="font-medium text-slate-700 group-hover:text-indigo-600">
                                    Vehicle Registration &amp; Insurance Details
                                </span>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                            </Link>
                            <Link
                                to="/driver/maintenance-request/add"
                                className="p-2.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 flex items-center justify-between transition-colors group"
                            >
                                <span className="font-medium text-slate-700 group-hover:text-indigo-600">
                                    Report Mechanical Issue / Breakdown
                                </span>
                                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                            </Link>
                            <Link
                                to="/driver/department-ticketing"
                                className="p-2.5 rounded-xl border border-rose-100 hover:bg-rose-50/50 flex items-center justify-between transition-colors group"
                            >
                                <span className="font-bold text-rose-700 flex items-center gap-1.5">
                                    <Phone className="w-3.5 h-3.5" /> Transport Desk Emergency SOS
                                </span>
                                <ChevronRight className="w-4 h-4 text-rose-400" />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Dashboard
