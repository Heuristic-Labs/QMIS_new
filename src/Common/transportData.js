/** Shared transport options for admission and other forms.
 * Routes/stops come from the campus transport-routes ops collection when API auth is on.
 */

import { getRoutes, hydrateRoutesFromApi } from '../Pages/TransportManager/RouteManagement/routeManagementData'
import { canUseOpsApi } from '../services/opsApi'
import { getAccessToken, isApiAuthEnabled } from '../services/apiClient'

export const MODE_OF_TRANSPORT_OPTIONS = [
    'School Bus',
    'Private Cabs',
    'Bicycle',
    'E-Vehicles',
    'Walk',
]

/** Offline / demo-only fallback when the transport API is unavailable. */
export const ROUTE_BUS_STOP_MAP = {
    'Route 1 - North Zone': ['Main Gate', 'City Center', 'North Market', 'Green Park'],
    'Route 2 - South Zone': ['South Gate', 'Railway Station', 'Industrial Area', 'Lake View'],
    'Route 3 - East Zone': ['East Gate', 'Hospital Road', 'College Circle', 'Temple Street'],
    'Route 4 - West Zone': ['West Gate', 'Mall Road', 'Stadium', 'Bus Terminal'],
}

const apiTransportMode = () => isApiAuthEnabled() && Boolean(getAccessToken()) && canUseOpsApi()

const stopLabel = (stop) => {
    if (!stop) return ''
    if (typeof stop === 'string') return stop.trim()
    return String(
        stop.name
        || stop.stopName
        || stop.busStop
        || stop.startLocation
        || stop.location
        || '',
    ).trim()
}

const routeLabel = (route) => String(route?.routeName || route?.name || route?.label || '').trim()

/** Bus-stop labels for a route row (from nested stops, else start location). */
export const busStopsForRouteRecord = (route) => {
    if (!route) return []
    const fromStops = (Array.isArray(route.stops) ? route.stops : [])
        .map(stopLabel)
        .filter(Boolean)
    if (fromStops.length) return [...new Set(fromStops)]
    const start = String(route.startLocation || '').trim()
    return start ? [start] : []
}

export const getLiveRouteOptions = () => {
    if (!apiTransportMode()) return Object.keys(ROUTE_BUS_STOP_MAP)
    return getRoutes()
        .map(routeLabel)
        .filter(Boolean)
}

/** @deprecated Prefer getLiveRouteOptions() after hydrate; kept for sync callers. */
export const ROUTE_OPTIONS = Object.keys(ROUTE_BUS_STOP_MAP)

export const getBusStopsByRoute = (routeName) => {
    const label = String(routeName || '').trim()
    if (!label) return []
    if (apiTransportMode()) {
        const match = getRoutes().find((route) => routeLabel(route) === label)
        if (match) return busStopsForRouteRecord(match)
        return []
    }
    return ROUTE_BUS_STOP_MAP[label] ?? []
}

export const isSchoolBusMode = (mode) => mode === 'School Bus'

/** Load campus routes into memory for admission pickers. */
export async function hydrateAdmissionTransportOptions() {
    if (!apiTransportMode()) {
        return {
            routes: Object.keys(ROUTE_BUS_STOP_MAP),
            source: 'demo',
        }
    }
    await hydrateRoutesFromApi()
    return {
        routes: getLiveRouteOptions(),
        source: 'api',
    }
}
