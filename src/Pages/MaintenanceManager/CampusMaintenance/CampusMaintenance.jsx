import { IntegrationNotice } from '../../../Common/ui'

/**
 * Maintenance Manager campus screen.
 * Work orders and generator logs have no collection in the ops registry.
 * Joint Director keeps the shared in-memory page; this route must not pretend a save succeeded.
 */
const CampusMaintenance = () => (
    <section className="space-y-4">
        <div className="rounded-2xl bg-white p-4 shadow-md">
            <h2 className="text-xl font-semibold text-black">Campus maintenance</h2>
            <p className="mt-1 text-sm text-[#667085]">
                Schedules, duties, spares, requests, purchase requests, and spare requirements already use their maintenance collections. Work orders and generator fuel logs do not.
            </p>
        </div>
        <IntegrationNotice
            state="disconnected"
            title="API MISSING — campus work orders"
            description="No collection stores a campus work order. maint-requests is the department request register (item, quantity, status), not a work order. Required contract: a maintenance work-order collection with serviceType, block, reportedBy, technician, issue, priority, status, reportedDate, and cost, written by the maintenance manager for their campus. This screen does not keep a browser record."
        />
        <IntegrationNotice
            state="disconnected"
            title="API MISSING — generator fuel log"
            description="No collection stores a DG generator log. Required contract: a maintenance generator-log collection with date, runningHours, fuelAdded, powerCutReason, and operator, written by the maintenance manager for their campus. This screen does not keep a browser record."
        />
    </section>
)

export default CampusMaintenance
