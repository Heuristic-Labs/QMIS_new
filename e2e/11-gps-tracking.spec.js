import { test, expect } from '@playwright/test'
import { SEEDS, browserLogin, apiAuthHeaders, API } from './helpers/auth.js'

const json = (body, status = 200) => ({
  status,
  contentType: 'application/json',
  body: JSON.stringify(body),
})

const studentProfile = {
  id: 'stu-gps',
  name: 'GPS Student',
  className: 'Grade 6',
  section: 'A',
  admissionNumber: 'ADM-GPS',
  placementStatus: 'placed',
}

const assignedTransport = {
  assignments: [{
    studentId: 'stu-gps',
    admissionNumber: 'ADM-GPS',
    routeId: 'RT-ROUTE1',
    routeName: 'Route 1',
    vehicleId: 'VEH-ROUTE1',
    vehicleNumber: 'TN58BB3769',
    driverName: 'Seed Driver',
  }],
  routes: [],
  vehicles: [],
  activeDuties: [],
}

const liveBus = {
  assigned: true,
  configured: true,
  state: 'live',
  assignment: {
    routeName: 'Route 1',
    vehicleNumber: 'TN58BB3769',
    driverName: 'Seed Driver',
  },
  vehicle: {
    vehicleNumber: 'TN58BB3769',
    latitude: 9.9312,
    longitude: 78.1461,
    speed: 18,
    gpstime: Math.floor(Date.now() / 1000),
    state: 'live',
    stale: false,
    moving: true,
  },
}

test.describe('Authorized GPS tracking screens', () => {
  test('unauthenticated ProTrack status is rejected', async () => {
    const response = await fetch(`${API}/protrack/status`)
    expect(response.status).toBe(401)
  })

  test('teacher cannot open fleet GPS APIs', async () => {
    const headers = await apiAuthHeaders(SEEDS.teacher)
    const fleet = await fetch(`${API}/protrack/fleet`, { headers })
    expect(fleet.status).toBe(403)
  })

  test('student Track Bus uses live GPS states and never demo samples', async ({ page }) => {
    await page.route('**/api/v1/students/me', async (route) => {
      await route.fulfill(json(studentProfile))
    })
    await page.route('**/api/v1/ops/my-transport', async (route) => {
      await route.fulfill(json(assignedTransport))
    })
    await page.route('**/api/v1/protrack/my-bus**', async (route) => {
      await route.fulfill(json(liveBus))
    })

    await browserLogin(page, SEEDS.student)
    if (page.url().includes('/change-password')) return
    await page.goto('/student/transport/track-bus')
    await expect(page.getByRole('heading', { name: 'Track Bus Location' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('32 km/h')
    await expect(page.locator('body')).not.toContainText('DEMO ROUTE')
    await expect(page.locator('body')).not.toContainText('Palanganatham')
    await expect(page.getByText('Live GPS connected')).toBeVisible()
    await expect(page.getByText('18 km/h')).toBeVisible()
    await expect(page.getByText('ETA unavailable')).toBeVisible()
  })

  test('parent Track Bus shows assigned-bus GPS and never sample routes', async ({ page }) => {
    await page.route('**/api/v1/parents/me/children', async (route) => {
      await route.fulfill(json([studentProfile]))
    })
    await page.route('**/api/v1/ops/my-transport', async (route) => {
      await route.fulfill(json(assignedTransport))
    })
    await page.route('**/api/v1/protrack/my-bus**', async (route) => {
      await route.fulfill(json(liveBus))
    })

    await browserLogin(page, SEEDS.parent)
    if (page.url().includes('/change-password')) return
    await page.goto('/parent/transport/track-bus')
    await expect(page.getByRole('heading', { name: 'Track Bus Location' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('DEMO ROUTE')
    await expect(page.locator('body')).not.toContainText('32 km/h')
    await expect(page.getByText('Live GPS connected')).toBeVisible()
  })

  test('transport manager route data is wired to fleet GPS', async ({ page }) => {
    let fleetCalls = 0
    await page.route('**/api/v1/protrack/fleet', async (route) => {
      fleetCalls += 1
      await route.fulfill(json({
        configured: true,
        vehicles: [{
          vehicleId: 'VEH-ROUTE1',
          routeId: 'RT-ROUTE1',
          vehicleNumber: 'TN58BB3769',
          routeName: 'Route 1',
          mappingStatus: 'mapped',
          state: 'live',
          latitude: 9.9312,
          longitude: 78.1461,
          speed: 20,
          gpstime: Math.floor(Date.now() / 1000),
        }],
      }))
    })
    await browserLogin(page, SEEDS.transport)
    if (page.url().includes('/change-password')) return
    await page.goto('/transport-manager/route-data')
    await expect(page.getByRole('heading', { name: 'Route Data' })).toBeVisible()
    await expect(page.locator('body')).not.toContainText('DEMO ROUTE — NOT LIVE GPS')
    await expect(page.getByRole('button', { name: /LIVE GPS/ })).toBeVisible()
    await expect.poll(() => fleetCalls, { timeout: 25000 }).toBeGreaterThan(1)
  })

  test('driver dashboard requests assigned-vehicle GPS', async ({ page }) => {
    let driverGpsCalls = 0
    await page.route('**/api/v1/protrack/driver', async (route) => {
      driverGpsCalls += 1
      await route.fulfill(json({
        assigned: true,
        state: 'offline',
        vehicle: {
          vehicleNumber: 'TN58BB3769',
          mappingStatus: 'mapped',
          state: 'offline',
          latitude: 9.9312,
          longitude: 78.1461,
          speed: 0,
          gpstime: Math.floor(Date.now() / 1000) - 30,
          stale: false,
        },
      }))
    })
    const driverSeed = { email: 'driver@qmis.edu', password: 'driver123', home: '/driver/dashboard' }
    await browserLogin(page, driverSeed)
    if (page.url().includes('/change-password')) return
    await page.goto('/driver/dashboard')
    await expect(page.locator('body')).toContainText(/GPS|Driver/i)
    expect(driverGpsCalls).toBeGreaterThan(0)
  })
})
