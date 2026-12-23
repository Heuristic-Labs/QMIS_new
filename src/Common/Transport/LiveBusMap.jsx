import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import { formatGpsTime } from '../../services/protrackApi'

const DEFAULT_CENTER = [9.9252, 78.1198]

const makeBusIcon = (label) =>
    L.divIcon({
        className: '',
        html: `
    <div style="display:flex;flex-direction:column;align-items:center;gap:5px;">
      <div style="background:#515DEF;border-radius:50%;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:3px solid white;box-shadow:0 4px 16px rgba(81,93,239,0.55);font-size:22px;">🚌</div>
      <div style="background:#515DEF;color:white;font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;white-space:nowrap;">${label || 'Bus'}</div>
    </div>`,
        iconSize: [0, 0],
        iconAnchor: [22, 22],
    })

function Recenter({ position }) {
    const map = useMap()
    useEffect(() => {
        if (position) map.setView(position, Math.max(map.getZoom(), 14))
    }, [map, position])
    return null
}

const stateLabel = (state, stale) => {
    if (stale && state === 'live') return 'STALE GPS'
    return ({
        live: 'LIVE GPS',
        stale: 'STALE GPS',
        offline: 'GPS OFFLINE',
        unmapped: 'GPS UNMAPPED',
        vendor_unavailable: 'VENDOR UNAVAILABLE',
        not_configured: 'GPS NOT CONFIGURED',
        vendor_error: 'GPS ERROR',
        no_position: 'NO GPS POSITION',
        no_assignment: 'NO ASSIGNED BUS',
    })[state] || 'GPS STATUS'
}

export default function LiveBusMap({
    vehicle,
    livePosition,
    routeName = '',
    vehicleNumber = '',
    driverName = '',
    driverContact = '',
    busLabel = '',
    state = '',
    stale = false,
    loading = false,
    error = '',
}) {
    const position = livePosition
    const busIcon = useMemo(() => makeBusIcon(busLabel || vehicleNumber || 'Bus'), [busLabel, vehicleNumber])
    const phone = String(driverContact || '').trim()
    const phoneHref = phone ? (phone.startsWith('+') ? `tel:${phone}` : `tel:+91${phone}`) : ''
    const badgeLive = state === 'live' && !stale

    return (
        <div className='flex flex-col'>
            <div className='flex items-center justify-between flex-wrap gap-3 px-4 py-3 border-b border-[#f2f4f7]'>
                <div>
                    <p className='text-[#0C1E5B] font-semibold text-base leading-tight'>{routeName || 'Assigned bus'}</p>
                    <p className='text-[#667085] text-xs'>
                        Vehicle: {vehicleNumber || '—'} &nbsp;·&nbsp; Driver: {driverName || '—'}
                    </p>
                </div>
                <div className='flex items-center gap-3'>
                    {phoneHref && (
                        <a
                            href={phoneHref}
                            className='flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100 transition-colors border border-emerald-200 rounded-full px-3 py-1.5'
                        >
                            <span className='text-emerald-700 text-xs font-semibold'>Call Driver</span>
                        </a>
                    )}
                    <div className={`flex items-center gap-2 rounded-full px-3 py-1.5 ${badgeLive ? 'bg-[#EDEEF5]' : 'bg-amber-50 border border-amber-200'}`}>
                        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${badgeLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                        <span className={`text-xs font-semibold tracking-wide ${badgeLive ? 'text-[#0C1E5B]' : 'text-amber-800'}`}>
                            {stateLabel(state, stale)}
                        </span>
                    </div>
                </div>
            </div>

            <div className='relative z-0 h-[60vh] min-h-[420px]'>
                {loading && !position && (
                    <div className='absolute inset-0 z-10 flex items-center justify-center bg-white/70 text-sm text-[#515DEF]'>
                        Loading live GPS…
                    </div>
                )}
                <MapContainer
                    center={position || DEFAULT_CENTER}
                    zoom={position ? 14 : 12}
                    style={{ height: '100%', width: '100%' }}
                    scrollWheelZoom
                >
                    <TileLayer
                        url='https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
                        attribution='&copy; OpenStreetMap &copy; CARTO'
                    />
                    <Recenter position={position} />
                    {position && (
                        <Marker position={position} icon={busIcon}>
                            <Popup>
                                <div className='text-sm font-semibold'>{busLabel || vehicleNumber || 'Bus'}</div>
                                <div className='text-xs text-gray-500 mt-1'>
                                    Last GPS: {formatGpsTime(vehicle?.gpstime)}
                                </div>
                                <div className='text-xs text-gray-500'>
                                    Speed: {vehicle?.speed != null ? `${vehicle.speed} km/h` : 'Unavailable'}
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>

            <div className='px-4 py-4 border-t border-[#f2f4f7] grid grid-cols-2 sm:grid-cols-4 gap-3'>
                <div>
                    <p className='text-[#667085] text-[11px]'>Speed</p>
                    <p className='text-[#0C1E5B] font-semibold'>{vehicle?.speed != null ? `${vehicle.speed} km/h` : 'Unavailable'}</p>
                </div>
                <div>
                    <p className='text-[#667085] text-[11px]'>Last GPS update</p>
                    <p className='text-[#0C1E5B] font-semibold'>{formatGpsTime(vehicle?.gpstime)}</p>
                </div>
                <div>
                    <p className='text-[#667085] text-[11px]'>Movement</p>
                    <p className='text-[#0C1E5B] font-semibold'>
                        {vehicle?.moving ? 'Moving' : vehicle?.speed != null ? 'Stopped' : 'Unavailable'}
                    </p>
                </div>
                <div>
                    <p className='text-[#667085] text-[11px]'>ETA</p>
                    <p className='text-[#0C1E5B] font-semibold'>ETA unavailable</p>
                </div>
            </div>
            {(error || stale) && (
                <p className='px-4 pb-4 text-xs text-amber-800'>
                    {stale ? 'Showing the last valid GPS position. ' : ''}
                    {error}
                </p>
            )}
        </div>
    )
}
