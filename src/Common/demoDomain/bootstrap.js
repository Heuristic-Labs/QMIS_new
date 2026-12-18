import { ensureTodayOccurrences } from './housekeeping'
import { scanDueNotifications } from './financeExtras'
import { getInventory } from './inventory'
import { getTickets } from './itTickets'
import { getApprovers, getClosureRules } from './governance'
import { purgeObsoleteDemoStorage } from './purgeObsoleteDemoStorage'

export function bootstrapDemoStores() {
    try {
        // Clear obsolete fabricated localStorage before any ensureSeed paths run.
        purgeObsoleteDemoStorage()
        ensureTodayOccurrences(new Date())
        scanDueNotifications()
        getInventory()
        getTickets()
        getApprovers()
        getClosureRules()
    } catch (error) {
        console.error('Demo store bootstrap failed', error)
    }
}
