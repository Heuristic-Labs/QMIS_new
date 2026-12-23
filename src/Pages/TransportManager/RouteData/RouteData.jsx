import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bus, ChevronRight } from 'lucide-react'
import { getRoutes, hydrateRoutesFromApi } from '../RouteManagement/routeManagementData'
import useProtrackLive from '../../../Common/Transport/useProtrackLive'
import { formatGpsTime } from '../../../services/protrackApi'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'

const RouteData = () => {
    const navigate = useNavigate()
    const [routes, setRoutes] = useState(() => getRoutes())
    const [routeFilter, setRouteFilter] = useState('')
    const live = useProtrackLive({ mode: 'fleet', pollMs: 20000 })

    useEffect(() => {
        hydrateRoutesFromApi().finally(() => setRoutes(getRoutes()))
    }, [])

    const byVehicle = new Map((live.fleet || []).map((row) => [String(row.vehicleId || ''), row]))
    const byRoute = new Map((live.fleet || []).map((row) => [String(row.routeId || ''), row]))
    const visibleRoutes = routes.filter((route) => {
        const needle = routeFilter.trim().toLowerCase()
        if (!needle) return true
        const name = String(route.routeName || '').trim().toLowerCase()
        const plate = String(route.vehicleNumber || '').trim().toLowerCase()
        const id = String(route.id || '').trim().toLowerCase()
        if (/^route\s*\d+$/.test(needle)) return name === needle
        return name.includes(needle) || plate.includes(needle) || id.includes(needle)
    })
    const fleetError = live.error || live.vendorError

    return (
        <section>
            <div className='bg-white rounded-2xl shadow-md p-4 mb-6'>
                <h2 className='text-xl font-medium text-black'>Route Data</h2>
                <p className='text-sm text-[#667085] mt-1'>
                    Select a route to view the live GPS position for that bus.
                </p>
                <IntegrationNotice
                    className='mt-3'
                    state={fleetError ? 'failed' : live.loading && !live.fleet.length ? 'syncing' : 'connected'}
                    title={fleetError ? 'Fleet GPS error' : 'Fleet GPS'}
                    description={fleetError || 'Each card shows the last authorized ProTrack position for that route vehicle.'}
                />
                <label className='mt-3 block text-xs font-medium text-[#667085]'>
                    Filter routes
                    <input
                        value={routeFilter}
                        onChange={(event) => setRouteFilter(event.target.value)}
                        placeholder='Route name or vehicle number'
                        className='mt-1 w-full rounded-md border border-[#E4E7EC] px-3 py-2 text-sm text-[#1E1E1E]'
                    />
                </label>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6'>
                {visibleRoutes.map((route) => {
                    const gps = byRoute.get(String(route.id)) || byVehicle.get(String(route.vehicleId || ''))
                    const badge = gps?.state === 'live' && !gps?.stale ? 'LIVE GPS' : (gps?.state || 'Waiting').toString().replaceAll('_', ' ').toUpperCase()
                    return (
                        <button
                            key={route.id}
                            type='button'
                            onClick={() => navigate(`/transport-manager/route-data/track/${route.id}`)}
                            className='bg-white rounded-2xl shadow-md overflow-hidden text-left hover:shadow-lg hover:ring-2 hover:ring-[#515DEF]/20 transition-all duration-200 cursor-pointer group'
                        >
                            <div className='relative h-28 bg-[#F4F6FF] px-4 py-3'>
                                <p className='text-xs font-semibold text-[#0C1E5B]'>{badge}</p>
                                <p className='text-xs text-[#667085] mt-2'>
                                    {gps?.latitude != null ? `${Number(gps.latitude).toFixed(5)}, ${Number(gps.longitude).toFixed(5)}` : 'No live coordinates'}
                                </p>
                                <p className='text-[11px] text-[#667085] mt-1'>Updated: {formatGpsTime(gps?.gpstime)}</p>
                            </div>
                            <div className='p-4'>
                                <div className='flex items-start justify-between gap-3'>
                                    <div className='min-w-0 flex-1'>
                                        <h3 className='text-base font-semibold text-[#0C1E5B] truncate group-hover:text-[#515DEF] transition-colors'>
                                            {route.routeName}
                                        </h3>
                                        <p className='text-xs text-[#667085] mt-1 truncate'>
                                            {route.startLocation} → {route.endLocation}
                                        </p>
                                    </div>
                                    <ChevronRight size={18} className='text-[#667085] shrink-0 mt-0.5 group-hover:text-[#515DEF] transition-colors' />
                                </div>
                                <div className='mt-4 pt-4 border-t border-[#f2f4f7] space-y-2'>
                                    <div className='flex items-center gap-2 text-sm text-[#667085]'>
                                        <Bus size={16} className='text-[#515DEF] shrink-0' />
                                        <span className='truncate'>
                                            <span className='font-medium text-[#1E1E1E]'>Bus:</span> {route.vehicleNumber}
                                        </span>
                                    </div>
                                    <div className='flex items-center gap-2 text-sm text-[#667085]'>
                                        <span className='truncate'>
                                            <span className='font-medium text-[#1E1E1E]'>GPS:</span> {gps?.mappingStatus || 'unknown'}
                                            {gps?.speed != null ? ` · ${gps.speed} km/h` : ''}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}

export default RouteData
