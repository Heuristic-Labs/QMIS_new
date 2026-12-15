import { test, expect } from '@playwright/test'
import { SEEDS, browserLogin, apiLogin } from './helpers/auth.js'

const ROLES = Object.entries(SEEDS)

test.describe('Role login loops (browser + API)', () => {
  for (const [key, seed] of ROLES) {
    test(`${key}: API login + browser dashboard`, async ({ page }) => {
      const api = await apiLogin(seed.email, seed.password)
      expect(api.access_token).toBeTruthy()
      expect(String(api.role || '').toLowerCase()).toBeTruthy()

      await browserLogin(page, seed)
      const homeRe = new RegExp(seed.home.replace(/\//g, '\\/'))
      await expect(page).toHaveURL(homeRe)
      // Dashboard should render without blank root crash
      await expect(page.locator('body')).not.toContainText('Something went wrong')
      // Prefer navigation over reload — Vite HMR / transient aborts flake page.reload().
      await page.goto(seed.home, { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(homeRe)
      await expect(page.locator('body')).not.toContainText('Something went wrong')
    })
  }
})
