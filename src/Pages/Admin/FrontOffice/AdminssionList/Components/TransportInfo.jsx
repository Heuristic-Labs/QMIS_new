import React, { useEffect, useMemo, useState } from 'react'
import {
    MODE_OF_TRANSPORT_OPTIONS,
    getBusStopsByRoute,
    getLiveRouteOptions,
    hydrateAdmissionTransportOptions,
    isSchoolBusMode,
} from '../../../../../Common/transportData'

const inputClass = 'text-sm font-normal text-[#1E1E1E] border border-[#D9D9D9] rounded-md px-2 py-3 w-full'
const disabledClass = 'text-sm font-normal text-[#808080] border border-[#D9D9D9] rounded-md px-2 py-3 w-full bg-[#F5F5F5] cursor-not-allowed'

const TransportInfo = ({ form, onChange }) => {
    const update = (key, value) => onChange?.(key, value)
    const schoolBusSelected = isSchoolBusMode(form.modeOfTransport)
    const [routeOptions, setRouteOptions] = useState(() => getLiveRouteOptions())
    const [loadingRoutes, setLoadingRoutes] = useState(true)
    const [routeError, setRouteError] = useState('')
    const [source, setSource] = useState('demo')

    useEffect(() => {
        let cancelled = false
        setLoadingRoutes(true)
        setRouteError('')
        hydrateAdmissionTransportOptions()
            .then((result) => {
                if (cancelled) return
                const routes = result.routes || []
                setRouteOptions(routes)
                setSource(result.source || 'api')
                // Drop demo labels (e.g. "Route 1 - North Zone") that are not on the campus.
                if (form.route && routes.length && !routes.includes(form.route)) {
                    update('route', '')
                    update('busStop', '')
                }
            })
            .catch((err) => {
                if (cancelled) return
                setRouteOptions([])
                setRouteError(err?.message || 'Transport routes could not be loaded.')
                setSource('error')
            })
            .finally(() => {
                if (!cancelled) setLoadingRoutes(false)
            })
        return () => {
            cancelled = true
        }
    }, [])

    const busStops = useMemo(() => getBusStopsByRoute(form.route), [form.route, routeOptions])

    const handleModeChange = (event) => {
        const nextMode = event.target.value
        update('modeOfTransport', nextMode)
        if (!isSchoolBusMode(nextMode)) {
            update('route', '')
            update('busStop', '')
        }
    }

    const handleRouteChange = (event) => {
        const nextRoute = event.target.value
        update('route', nextRoute)
        if (form.busStop && !getBusStopsByRoute(nextRoute).includes(form.busStop)) {
            update('busStop', '')
        }
    }

    return (
        <div className='space-y-3'>
            {schoolBusSelected && loadingRoutes ? (
                <p className='text-xs text-[#667085]'>Loading campus bus routes…</p>
            ) : null}
            {schoolBusSelected && routeError ? (
                <p className='text-xs text-rose-600'>{routeError}</p>
            ) : null}
            {schoolBusSelected && !loadingRoutes && source === 'api' && routeOptions.length === 0 ? (
                <p className='text-xs text-amber-700'>
                    No bus routes on the campus yet. Ask Transport Manager to add routes under Route Management.
                </p>
            ) : null}
            <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 lg:mt-2 mt-2'>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='modeOfTransport' className='text-base font-medium text-[#1E1E1E]'>Mode of Transport:</label>
                    <select id='modeOfTransport' value={form.modeOfTransport} onChange={handleModeChange} className={inputClass}>
                        <option value=''>Select Mode of Transport</option>
                        {MODE_OF_TRANSPORT_OPTIONS.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='routeList' className='text-base font-medium text-[#1E1E1E]'>Route List:</label>
                    <select
                        id='routeList'
                        value={form.route}
                        onChange={handleRouteChange}
                        disabled={!schoolBusSelected || loadingRoutes}
                        className={schoolBusSelected ? inputClass : disabledClass}
                    >
                        <option value=''>
                            {!schoolBusSelected
                                ? 'Select School Bus first'
                                : loadingRoutes
                                    ? 'Loading routes…'
                                    : 'Select Route List'}
                        </option>
                        {routeOptions.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
                <div className='flex flex-col gap-y-2'>
                    <label htmlFor='busStop' className='text-base font-medium text-[#1E1E1E]'>Bus Stop:</label>
                    <select
                        id='busStop'
                        value={form.busStop}
                        onChange={(event) => update('busStop', event.target.value)}
                        disabled={!schoolBusSelected || !form.route}
                        className={schoolBusSelected && form.route ? inputClass : disabledClass}
                    >
                        <option value=''>
                            {!schoolBusSelected
                                ? 'Select School Bus first'
                                : form.route
                                    ? (busStops.length ? 'Select Bus Stop' : 'No stops on this route')
                                    : 'Select route first'}
                        </option>
                        {busStops.map((item) => (
                            <option key={item} value={item}>{item}</option>
                        ))}
                    </select>
                </div>
            </div>
        </div>
    )
}

export default TransportInfo
