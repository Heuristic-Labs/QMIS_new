import React, { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import LiveBusMap from '../../../Common/Transport/LiveBusMap'
import useProtrackLive from '../../../Common/Transport/useProtrackLive'
import { getRouteById, hydrateRoutesFromApi } from '../RouteManagement/routeManagementData'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'

const Field = ({ label, value }) => (
    <div className='flex flex-col gap-y-1'>
        <span className='text-xs font-medium uppercase tracking-wide text-[#808080]'>{label}</span>
        <span className='text-sm text-[#1E1E1E] font-medium'>{value || '—'}</span>
    </div>
)

const TrackBus = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [route, setRoute] = useState(() => getRouteById(id))

    useEffect(() => {
        hydrateRoutesFromApi().finally(() => setRoute(getRouteById(id)))
    }, [id])

    const vehicleId = route?.vehicleId || route?.id || ''
    const live = useProtrackLive({
        mode: 'vehicle',
        vehicleId,
        enabled: Boolean(vehicleId),
    })
    const gps = live.vehicle

    return (
        <section className='space-y-6'>
            <div className='flex flex-wrap items-center gap-3'>
                <button
                    type='button'
                    onClick={() => navigate('/transport-manager/route-data')}
                    className='inline-flex items-center gap-2 text-sm text-[#515DEF] border border-[#515DEF] rounded-md px-4 py-2 hover:bg-[#515DEF] hover:text-white transition-colors cursor-pointer'
                >
                    <ArrowLeft size={18} />
                    Back to Route Data
                </button>
            </div>

            {!route ? (
                <div className='bg-white rounded-2xl shadow-md p-8 text-center text-[#667085]'>
                    Route not found or could not be loaded.
                </div>
            ) : (
                <>
                    <div className='bg-white rounded-2xl shadow-md p-4'>
                        <h1 className='text-2xl font-semibold text-black'>{route.routeName}</h1>
                        <p className='text-sm text-[#667085] mt-2'>
                            <span className='font-medium text-[#1E1E1E]'>Route ID: {route.id}</span>
                            {' · '}
                            <span>{route.distance} · {route.estimatedTime}</span>
                        </p>
                        <IntegrationNotice
                            className='mt-3'
                            state={live.error ? 'failed' : gps?.state === 'live' ? 'connected' : 'disconnected'}
                            title={gps?.state === 'live' ? 'Live GPS connected' : 'GPS status'}
                            description={live.error || (gps?.mappingStatus === 'vendor_unavailable'
                                ? 'This route GPS IMEI is not available on the vendor account. Another bus is not substituted.'
                                : 'Showing the authorized ProTrack position for this route vehicle.')}
                        />
                    </div>

                    <div className='bg-white rounded-2xl shadow-md p-4'>
                        <h2 className='text-lg font-semibold text-black mb-4'>Route Details</h2>
                        <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4'>
                            <Field label='Vehicle Number' value={route.vehicleNumber} />
                            <Field label='Vehicle ID' value={route.vehicleId} />
                            <Field label='Driver Name' value={route.driverName} />
                            <Field label='Driver Contact' value={route.driverContact} />
                            <Field label='Start Location' value={route.startLocation} />
                            <Field label='End Location' value={route.endLocation} />
                            <Field label='Pick Up Time' value={route.pickUpTime} />
                            <Field label='Drop Time' value={route.dropTime} />
                            <Field label='Total Stops' value={route.totalStops} />
                            <Field label='Support Staff' value={route.supportStaff} />
                            <Field label='GPS mapping' value={gps?.mappingStatus} />
                            <Field label='GPS IMEI' value={gps?.imei || route.gpsImei || route.imei} />
                            <Field label='Vendor account' value={(gps?.vendorAccounts || []).join(', ')} />
                        </div>
                    </div>

                    <div className='bg-white rounded-2xl shadow-md overflow-hidden'>
                        <LiveBusMap
                            vehicle={gps}
                            livePosition={live.livePosition}
                            routeName={route.routeName}
                            vehicleNumber={route.vehicleNumber}
                            driverName={route.driverName}
                            driverContact={route.driverContact}
                            busLabel={route.vehicleNumber || route.vehicleId}
                            state={gps?.state || live.state}
                            stale={live.stale || gps?.stale}
                            loading={live.loading}
                            error={live.error}
                        />
                    </div>
                </>
            )}
        </section>
    )
}

export default TrackBus
