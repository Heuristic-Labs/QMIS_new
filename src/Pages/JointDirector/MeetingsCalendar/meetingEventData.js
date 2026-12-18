import { ensureCampusSeed, saveCampusJson, hydrateCampusKey, usesCampusApiForKey } from '../../../services/campusJsonStore'

const DEFAULT_SEED_EVENTS = []

export function getSeedEvents() {
    return ensureCampusSeed('schoolerp-jd-meetings-v1', DEFAULT_SEED_EVENTS)
}
export function saveSeedEvents(rows) {
    return saveCampusJson('schoolerp-jd-meetings-v1', rows)
}
export function hydrateSeedEventsFromApi() {
    if (!usesCampusApiForKey('schoolerp-jd-meetings-v1')) return Promise.resolve(false)
    return hydrateCampusKey('schoolerp-jd-meetings-v1', DEFAULT_SEED_EVENTS)
}
export const SEED_EVENTS = DEFAULT_SEED_EVENTS
