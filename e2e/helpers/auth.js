/* global process */
/** Shared login helpers for QMIS E2E (live API + browser). */

export const API = process.env.E2E_API_BASE || 'http://127.0.0.1:8000/api/v1'
export const APP = process.env.E2E_APP_BASE || 'http://127.0.0.1:5173'

export const SEEDS = {
  admin: { email: 'admin@qmis.edu', password: 'admin123', home: '/admin/dashboard' },
  hr: { email: 'hr@qmis.edu', password: 'hr12345', home: '/hr/dashboard' },
  accounthead: { email: 'accounthead@qmis.edu', password: 'accounts123', home: '/account-head/dashboard' },
  teacher: { email: 'teacher@qmis.edu', password: 'teacher123', home: '/teacher/dashboard' },
  coordinator: { email: 'coordinator@qmis.edu', password: 'coord123', home: '/coordinator/dashboard' },
  principal: { email: 'principal@qmis.edu', password: 'principal123', home: '/principal/dashboard' },
  director: { email: 'director@qmis.edu', password: 'director123', home: '/director/dashboard' },
  prm: { email: 'prm@qmis.edu', password: 'prm12345', home: '/front-office/dashboard' },
  pro: { email: 'pro@qmis.edu', password: 'pro12345', home: '/pro/dashboard' },
  fileroom: { email: 'fileroom@qmis.edu', password: 'fileroom123', home: '/file-room/dashboard' },
  cctv: { email: 'cctv@qmis.edu', password: 'cctv12345', home: '/cctv/dashboard' },
  transport: { email: 'transportmanager@qmis.edu', password: 'transport123', home: '/transport-manager/dashboard' },
  maintenance: { email: 'maintenancemanager@qmis.edu', password: 'maintenance123', home: '/maintenance-manager/dashboard' },
  housekeeping: { email: 'housekeepingmanager@qmis.edu', password: 'housekeeping123', home: '/housekeeping-manager/dashboard' },
  superadmin: { email: 'superadmin@qmis.edu', password: 'superadmin123', home: '/super-admin/dashboard' },
  student: { email: 'student@qmis.edu', password: 'student123', home: '/student/dashboard' },
  // Parent home is select-child; dashboard only after a linked student is chosen.
  parent: { email: 'parent@qmis.edu', password: 'parent123', home: '/parent/select-child' },
  financeAssistant: { email: 'finance.assistant@qmis.edu', password: 'finance123', home: '/account-head/dashboard' },
  stationery: { email: 'stationerystoremanager@qmis.edu', password: 'stationery123', home: '/stationery-store-manager/dashboard' },
  gatekeeper: { email: 'gatekeeper@qmis.edu', password: 'gatekeeper123', home: '/gate-keeper/dashboard' },
}

export async function apiLogin(email, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`login failed ${res.status}: ${JSON.stringify(body)}`)
  return body
}

export async function apiAuthHeaders(seed) {
  const body = await apiLogin(seed.email, seed.password)
  return {
    Authorization: `Bearer ${body.access_token}`,
    'Content-Type': 'application/json',
  }
}

export async function browserLogin(page, seed) {
  await page.goto(`${APP}/signin`)
  await page.waitForSelector('#login-identifier', { timeout: 15000 })
  await page.locator('#login-identifier').fill(seed.email)
  await page.locator('#login-password').fill(seed.password)
  await Promise.all([
    page.waitForURL((url) => !url.pathname.includes('/signin'), { timeout: 45000 }),
    page.getByRole('button', { name: /Sign In to Workspace/i }).click(),
  ])
  // Forced password-change gate is still a successful auth loop.
  if (page.url().includes('/change-password')) return
  // Let the post-login redirect and its document load finish before the caller navigates again;
  // a goto issued mid-redirect is what produced the rare net::ERR_ABORTED flake.
  await page.waitForLoadState('load')
  await page.waitForTimeout(300)
}
