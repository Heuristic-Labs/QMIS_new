import React, { useEffect, useMemo, useState } from 'react'
import BusRouteCard from './Components/BusRouteCard'
import IntegrationNotice from '../../../Common/ui/IntegrationNotice'
import LiveBusMap from '../../../Common/Transport/LiveBusMap'
import useProtrackLive from '../../../Common/Transport/useProtrackLive'
import { useActiveStudent } from '../../../context/ActiveStudentContext'
import { getMyTransportApi } from '../../../services/protrackApi'

const matchAssignment = (rows, student) => {
    if (!student) return null
    const id = String(student.id || '')
    const admission = String(student.admissionNumber || student.admissionNo || '')
    return (rows || []).find((row) => {
        const keys = [
            row.studentId,
            row.student_id,
            row.admissionNumber,
            row.admissionNo,
        ].map((value) => String(value || ''))
        return (id && keys.includes(id)) || (admission && keys.includes(admission))
    }) || null
}

const TrackBus = ({ showRouteDetails = false }) => {
    const { activeStudent } = useActiveStudent()
    const [transport, setTransport] = useState(null)
    const [loadError, setLoadError] = useState('')
    const [ready, setReady] = useState(false)

    useEffect(() => {
        let active = true
        setReady(false)
        getMyTransportApi()
            .then((payload) => {
                if (!active) return
                setTransport(payload)
                setLoadError('')
            })
            .catch((err) => {
                if (!active) return
                setLoadError(err?.message || 'Could not load the assigned bus.')
            })
            .finally(() => {
                if (active) setReady(true)
            })
        return () => {
            active = false
        }
    }, [activeStudent?.id, activeStudent?.admissionNumber])

    const assignment = useMemo(
        () => matchAssignment(transport?.assignments, activeStudent),
        [transport, activeStudent],
    )
    const live = useProtrackLive({
        mode: 'my-bus',
        studentId: activeStudent?.id || activeStudent?.admissionNumber || '',
        enabled: Boolean(assignment),
    })

    const routeView = live.assignment || assignment
    const notice = (() => {
        if (!ready) return { state: 'syncing', title: 'Loading assigned bus', description: 'Checking the transport allocation for this student.' }
        if (loadError) return { state: 'failed', title: 'Could not load transport assignment', description: loadError }
        if (!assignment) return { state: 'disconnected', title: 'No assigned bus', description: 'This student does not have a transport allocation, so live tracking stays off.' }
        if (live.loading && !live.vehicle) return { state: 'syncing', title: 'Loading live GPS', description: 'Fetching the latest authorized bus position.' }
        if (live.state === 'not_configured') return { state: 'disconnected', title: 'GPS not configured', description: 'ProTrack credentials are not set on the server.' }
        if (live.state === 'vendor_unavailable' || live.state === 'unmapped') {
            return { state: 'failed', title: 'GPS device unavailable', description: 'The assigned bus has no confirmed vendor GPS device. Another bus is never shown in its place.' }
        }
        if (live.state === 'offline') return { state: 'disconnected', title: 'GPS offline', description: 'The assigned bus GPS device is offline. The last known position is shown only when one exists.' }
        if (live.stale || live.state === 'stale') return { state: 'disconnected', title: 'Stale GPS position', description: 'The last GPS update is older than five minutes.' }
        if (live.error) return { state: 'failed', title: 'Live GPS failed', description: live.error }
        if (live.state === 'live') return { state: 'connected', title: 'Live GPS connected', description: 'Showing the assigned bus position from ProTrack.' }
        return { state: 'disconnected', title: 'Waiting for GPS', description: 'No current GPS position is available for the assigned bus.' }
    })()

    return (
        <section>
            {showRouteDetails && (
                <BusRouteCard
                    title="Bus Route Details"
                    route={routeView ? {
                        routeName: routeView.routeName,
                        vehicleId: assignment?.vehicleId || live.vehicle?.vehicleId,
                        vehicleNumber: routeView.vehicleNumber,
                        driverName: routeView.driverName,
                        driverContact: routeView.driverContact,
                        pickupLocation: routeView.pickupLocation || routeView.startLocation,
                        pickupTime: routeView.pickUpTime || routeView.pickupTime,
                        dropLocation: routeView.dropLocation || routeView.endLocation,
                        dropTime: routeView.dropTime,
                        routeStops: assignment?.routeStops || routeView.routeName,
                    } : null}
                />
            )}

            <div className={`bg-white rounded-2xl shadow-md p-4 ${showRouteDetails ? 'mt-8' : ''}`}>
                <h2 className='text-xl font-medium text-black'>Track Bus Location</h2>
                <IntegrationNotice
                    state={notice.state}
                    title={notice.title}
                    description={notice.description}
                    className='mt-3'
                />
            </div>

            {assignment && (
                <div className='bg-white rounded-2xl shadow-md mt-8 overflow-hidden'>
                    <LiveBusMap
                        vehicle={live.vehicle}
                        livePosition={live.livePosition}
                        routeName={routeView?.routeName}
                        vehicleNumber={routeView?.vehicleNumber}
                        driverName={routeView?.driverName}
                        driverContact={routeView?.driverContact}
                        busLabel={routeView?.vehicleNumber}
                        state={live.state}
                        stale={live.stale}
                        loading={live.loading}
                        error={live.error}
                    />
                </div>
            )}
        </section>
    )
}

export default TrackBus
