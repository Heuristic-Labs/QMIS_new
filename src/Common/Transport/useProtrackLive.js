import { useCallback, useEffect, useRef, useState } from 'react'
import {
    canUseProtrackApi,
    datastatusLabel,
    getDriverTrackApi,
    getFleetTrackApi,
    getMyBusTrackApi,
    getVehicleTrackApi,
} from '../../services/protrackApi'

const DEFAULT_POLL_MS = 20000
const MAX_BACKOFF_MS = 60000

const vehiclePosition = (vehicle) => {
    if (!vehicle) return null
    const lat = Number(vehicle.latitude)
    const lng = Number(vehicle.longitude)
    return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null
}

/**
 * Poll authorized GPS endpoints for Parent / Student / Driver / Transport maps.
 * Never falls back to an arbitrary device (wrong-bus risk).
 * Clients do not send a free-form IMEI; the API resolves the assigned vehicle.
 */
export default function useProtrackLive(opts = {}) {
    const {
        mode = 'my-bus',
        studentId = '',
        vehicleId = '',
        pollMs = DEFAULT_POLL_MS,
        enabled = true,
    } = opts

    const [payload, setPayload] = useState(null)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const inFlight = useRef(false)
    const failures = useRef(0)
    const lastGood = useRef(null)
    const timer = useRef(null)

    const load = useCallback(async () => {
        if (!enabled || !canUseProtrackApi()) {
            setError(canUseProtrackApi() ? '' : 'Sign in to load live GPS.')
            return
        }
        if (mode === 'vehicle' && !vehicleId) {
            setError('This route has no vehicle to track.')
            return
        }
        if (inFlight.current) return
        inFlight.current = true
        setLoading((prev) => prev || !lastGood.current)
        try {
            let next = null
            if (mode === 'fleet') next = await getFleetTrackApi()
            else if (mode === 'vehicle') next = await getVehicleTrackApi(vehicleId)
            else if (mode === 'driver') next = await getDriverTrackApi()
            else next = await getMyBusTrackApi(studentId || undefined)

            lastGood.current = next
            failures.current = 0
            setPayload(next)
            setError('')
        } catch (err) {
            failures.current += 1
            setError(err?.message || 'Live GPS request failed.')
            if (lastGood.current) setPayload(lastGood.current)
        } finally {
            inFlight.current = false
            setLoading(false)
        }
    }, [enabled, mode, studentId, vehicleId])

    useEffect(() => {
        lastGood.current = null
        failures.current = 0
        setPayload(null)
        setError('')
        if (!enabled) return undefined

        let active = true
        const schedule = (delay) => {
            timer.current = setTimeout(async () => {
                if (!active) return
                await load()
                if (!active) return
                const backoff = Math.min(MAX_BACKOFF_MS, pollMs * (2 ** Math.max(0, failures.current)))
                schedule(failures.current ? backoff : pollMs)
            }, delay)
        }

        setLoading(true)
        load().finally(() => {
            if (active) schedule(pollMs)
        })

        return () => {
            active = false
            if (timer.current) clearTimeout(timer.current)
        }
    }, [enabled, load, pollMs])

    const vehicle = payload?.vehicle || null
    const fleet = Array.isArray(payload?.vehicles) ? payload.vehicles : []
    const track = vehicle
    const livePosition = vehiclePosition(vehicle)
    const stale = Boolean(vehicle?.stale) || Boolean(error && lastGood.current)
    const state = payload?.state || vehicle?.state || ''

    const stats = {
        progress: state === 'live' ? 'Live GPS' : (state || '—'),
        distanceLeft: 'ETA unavailable',
        eta: 'ETA unavailable',
        speed: vehicle?.speed != null ? `${vehicle.speed} km/h` : 'Unavailable',
        lastUpdate: vehicle?.gpstime || null,
    }

    return {
        payload,
        vehicle,
        fleet,
        track,
        livePosition,
        stats,
        state,
        stale,
        liveStatusLabel: vehicle ? datastatusLabel(vehicle.datastatus) : '',
        error,
        loading,
        refresh: load,
        assignment: payload?.assignment || null,
        configured: payload?.configured,
        vendorError: payload?.vendorError || '',
        assigned: payload?.assigned,
    }
}
