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
      if (page.url().includes('/change-password')) {
        test.info().annotations.push({ type: 'note', description: `${key} forced password change gate` })
        return
      }
      const homeRe = new RegExp(seed.home.replace(/\//g, '\\/'))
      await expect(page).toHaveURL(homeRe)
      // Dashboard / role home should render without blank root crash
      await expect(page.locator('body')).not.toContainText('Something went wrong')
      if (key === 'parent' && page.url().includes('/parent/select-child')) {
        // Retained parent login with zero linked students: honest empty state (no fabricated child).
        await expect(page.getByTestId('parent-no-children')).toBeVisible()
      }
      // Prefer navigation over reload — Vite HMR / transient aborts flake page.reload().
      await page.goto(seed.home, { waitUntil: 'domcontentloaded' })
      await expect(page).toHaveURL(homeRe)
      await expect(page.locator('body')).not.toContainText('Something went wrong')
    })
  }
})
