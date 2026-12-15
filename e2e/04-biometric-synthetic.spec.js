import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'

test.describe('Biometric synthetic loops (ADMS off)', () => {
  test('dashboard-summary API + admin biometric panel', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.admin)
    const summary = await fetch(`${API}/essl/dashboard-summary?audience=admin`, { headers })
    expect(summary.status).toBe(200)
    const body = await summary.json()
    expect(body).toBeTruthy()

    await browserLogin(page, SEEDS.admin)
    await expect(page.locator('body')).toContainText(/biometric|punch|Attendance|Dashboard/i)
    await page.goto('/admin/attendance/biometric')
    await page.reload()
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })

  test('ADMS remains disabled; agent/status readable', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.admin)
    const status = await fetch(`${API}/essl/status`, { headers })
    expect(status.status).toBe(200)
    const body = await status.json()
    // Production policy: ADMS should stay off unless explicitly enabled
    if (body && typeof body === 'object' && 'adms_enabled' in body) {
      expect(body.adms_enabled).toBeFalsy()
    }
    await browserLogin(page, SEEDS.admin)
    await page.goto('/admin/biometric-mapping')
    await page.reload()
  })
})
