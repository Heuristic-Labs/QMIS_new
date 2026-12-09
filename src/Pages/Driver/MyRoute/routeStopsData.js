export const CLASS_OPTIONS = ['12th', '11th', '10th', '9th']
export const SECTION_OPTIONS = ['A', 'B', 'C', 'D']
export const DAY_OPTIONS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Surampatti demo stops retired — API / fail-closed empty until route feed exists. */
export const ROUTE_STOPS = []

export const filterRouteStops = ({
    stops = ROUTE_STOPS,
    search = '',
    className = '',
    section = '',
    day = '',
} = {}) => {
    const query = String(search || '').trim().toLowerCase()
    return (stops || []).filter((stop) => {
        if (className && String(stop.className || '') !== className) return false
        if (section && String(stop.section || '') !== section) return false
        if (day && String(stop.day || '') !== day) return false
        if (!query) return true
        return [stop.pickupPoint, stop.landmark, stop.stopNo]
            .join(' ')
            .toLowerCase()
            .includes(query)
    })
}
