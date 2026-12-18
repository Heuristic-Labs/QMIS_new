import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'

test.describe('Student and Parent portals (Phase 2)', () => {
  test('Student login → dashboard → authorized views', async ({ page }) => {
    await browserLogin(page, SEEDS.student)
    await expect(page).toHaveURL(/\/student\/dashboard|\/change-password/)
    if (page.url().includes('/change-password')) {
      test.info().annotations.push({ type: 'note', description: 'student forced password change gate' })
      return
    }
    await expect(page.locator('body')).toContainText(/Student|Dashboard|Welcome|My/i)

    await page.goto('/student/class/timetable-list')
    await page.reload()
    await expect(page.locator('body')).not.toContainText('Something went wrong')

    await page.goto('/student/dashboard')
    // Student must not reach admin
    await page.goto('/admin/dashboard')
    await page.waitForTimeout(800)
    expect(page.url()).not.toMatch(/\/admin\/dashboard/)
  })

  test('Parent login → dashboard → fee/attendance surfaces', async ({ page }) => {
    await browserLogin(page, SEEDS.parent)
    await expect(page).toHaveURL(/\/parent\/(dashboard|select-child)|\/change-password/)
    if (page.url().includes('/change-password')) {
      test.info().annotations.push({ type: 'note', description: 'parent forced password change gate' })
      return
    }

    if (page.url().includes('/parent/select-child')) {
      // No linked student after demo-child removal — empty state, not a broken page.
      await expect(page.locator('body')).toContainText(/Welcome|Select Child|No children linked|No linked student/i)
      await expect(page.locator('body')).not.toContainText('Something went wrong')
      const headers = await apiAuthHeaders(SEEDS.parent)
      const myFees = await fetch(`${API}/finance/my-fees`, { headers })
      expect([200, 404].includes(myFees.status)).toBeTruthy()
      await page.goto('/teacher/dashboard')
      await page.waitForTimeout(800)
      expect(page.url()).not.toMatch(/\/teacher\/dashboard/)
      return
    }

    await expect(page.locator('body')).toContainText(/Parent|Dashboard|Child|Fee|Welcome/i)

    const headers = await apiAuthHeaders(SEEDS.parent)
    const myFees = await fetch(`${API}/finance/my-fees`, { headers })
    expect([200, 404].includes(myFees.status)).toBeTruthy()

    await page.goto('/parent/dashboard')
    await page.reload()
    // Parent must not reach teacher workspace
    await page.goto('/teacher/dashboard')
    await page.waitForTimeout(800)
    expect(page.url()).not.toMatch(/\/teacher\/dashboard/)
  })

  test('Parent sees only own hostel gate passes (authorization)', async ({ page }) => {
    const prm = await apiAuthHeaders(SEEDS.prm)
    const parent = await apiAuthHeaders(SEEDS.parent)

    // Create a pass for a foreign student id — parent list must not include it
    const foreign = await fetch(`${API}/front-office/hostel-gate-passes`, {
      method: 'POST',
      headers: prm,
      body: JSON.stringify({
        studentId: `FOREIGN-E2E-${Date.now()}`,
        studentName: 'Foreign Kid',
        classSection: '9-B',
        hostel: 'QMIS Hostel',
        leaveType: 'Home Visit',
        reason: 'E2E isolation',
        outDate: '15-04-2026',
        outTime: '16:00',
        returnDate: '16-04-2026',
        returnTime: '18:00',
        status: 'Pending',
      }),
    })
    expect(foreign.status).toBe(201)
    const foreignPass = await foreign.json()

    const listed = await fetch(`${API}/front-office/parent/hostel-gate-passes`, { headers: parent })
    expect(listed.status).toBe(200)
    const rows = await listed.json()
    expect(rows.some((r) => r.id === foreignPass.id)).toBeFalsy()

    // Full FO collection closed to parents
    const denied = await fetch(`${API}/front-office/hostel-gate-passes`, { headers: parent })
    expect(denied.status).toBe(403)

    await browserLogin(page, SEEDS.parent)
    if (!page.url().includes('/change-password')) {
      // With no linked child, guardian shell stays on select-child (or redirects there).
      await page.goto('/parent/dashboard')
      await expect(page).toHaveURL(/\/parent\/(dashboard|select-child)/)
      await expect(page.locator('body')).not.toContainText('Something went wrong')
    }
  })

  test('Student/parent cannot mutate finance refunds', async ({ page }) => {
    for (const seed of [SEEDS.student, SEEDS.parent]) {
      const headers = await apiAuthHeaders(seed)
      const put = await fetch(`${API}/finance/refunds`, {
        method: 'PUT',
        headers,
        body: JSON.stringify([
          {
            id: `REF-PORTAL-DENY-${Date.now()}`,
            studentId: 'X',
            refundAmount: 1,
            status: 'Requested',
            reason: 'should fail',
          },
        ]),
      })
      expect([401, 403].includes(put.status)).toBeTruthy()
    }
    await browserLogin(page, SEEDS.student)
  })
})
