import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const read = (relative) => readFileSync(fileURLToPath(new URL(relative, import.meta.url)), 'utf8')

test('shared GPS hook polls authorized endpoints and stops on unmount', () => {
    const source = read('../useProtrackLive.js')
    assert.match(source, /getMyBusTrackApi/)
    assert.match(source, /getFleetTrackApi/)
    assert.match(source, /getVehicleTrackApi/)
    assert.match(source, /getDriverTrackApi/)
    assert.match(source, /inFlight/)
    assert.match(source, /MAX_BACKOFF_MS/)
    assert.match(source, /clearTimeout/)
    assert.match(source, /lastGood/)
    assert.match(source, /DEFAULT_POLL_MS = 20000/)
    assert.doesNotMatch(source, /devicesList\[0\]/)
    assert.doesNotMatch(source, /preferredImei/)
})

test('live map never draws sample speed, ETA, or Palanganatham demo geometry', () => {
    const source = read('../LiveBusMap.jsx')
    assert.match(source, /ETA unavailable/)
    assert.doesNotMatch(source, /32 km\/h/)
    assert.doesNotMatch(source, /Palanganatham/)
    assert.doesNotMatch(source, /ROUTE_COORDS/)
})
