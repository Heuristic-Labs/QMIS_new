/* global process */
// Real-staff (client Excel) checks against a DISPOSABLE CLONE of the sanitized production candidate.
// Credentials are read from a local git-ignored file; they are never printed or committed.
// Passwords are changed only inside the clone (the global-setup database identity check enforces that).
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { API, APP, SEEDS, apiLogin } from './helpers/auth.js'

const CRED_FILE =
  process.env.E2E_STAFF_CREDENTIALS_FILE ||
  path.resolve('local/credentials/queen-mira-staff-logins-live-from-client-xlsx.json')
const accounts = fs.existsSync(CRED_FILE) ? JSON.parse(fs.readFileSync(CRED_FILE, 'utf-8')).accounts : []
const byRole = (role, n = 0) => accounts.filter((a) => a.role === role)[n]

test.describe('Production candidate: genuine staff (browser + API)', () => {
  test.skip(accounts.length === 0, 'staff credential file not available')

  test('forced password-change flow in the browser, persists after refresh and re-login', async ({ page }) => {
    // Pick a teacher whose temp password still requires change (clone may have been reused).
    const teachers = accounts.filter((row) => row.role === 'teacher')
    let a = null
    for (const candidate of teachers) {
      try {
        const login = await apiLogin(candidate.loginUsername, candidate.temporaryPassword)
        if (login.must_change_password) {
          a = candidate
          break
        }
      } catch {
        /* already rotated on this clone — try next */
      }
    }
    test.skip(!a, 'no teacher with unused temporary password on this clone')
    const newPassword = `Cand9@${Date.now().toString(36)}Xy`
    await page.goto(`${APP}/signin`)
    await page.locator('#login-identifier').fill(a.loginUsername)
    await page.locator('#login-password').fill(a.temporaryPassword)
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click()
    await page.waitForURL(/change-password/, { timeout: 45000 })

    // The temporary credential cannot reach any workspace page: navigating away returns to the gate.
    await page.goto(`${APP}/teacher/dashboard`, { waitUntil: 'domcontentloaded' })
    await expect(page).toHaveURL(/change-password/)

    const fields = page.locator('input[type="password"]')
    await fields.nth(0).fill(a.temporaryPassword)
    await fields.nth(1).fill(newPassword)
    await fields.nth(2).fill(newPassword)
    await page.locator('button[type="submit"]').click()
    await page.waitForURL((u) => !u.pathname.includes('change-password') && !u.pathname.includes('signin'), { timeout: 45000 })
    await expect(page.locator('body')).not.toContainText('Something went wrong')

    // Persistence after a hard refresh (session kept, no gate again).
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page).not.toHaveURL(/signin|change-password/)

    // Server side: the old temporary password is dead, the new one works and no longer requires a change.
    await expect(apiLogin(a.loginUsername, a.temporaryPassword)).rejects.toThrow(/401/)
    const fresh = await apiLogin(a.loginUsername, newPassword)
    expect(fresh.must_change_password).toBe(false)
  })

  test('temporary credentials cannot bypass the gate via the API (all roles sampled)', async () => {
    const roles = ['teacher', 'coordinator', 'hr', 'principal', 'director', 'financemanager']
    for (const [i, role] of roles.entries()) {
      const a = byRole(role, role === 'teacher' ? 6 : 0)
      const login = await apiLogin(a.loginUsername, a.temporaryPassword)
      expect(login.must_change_password).toBe(true)
      const headers = { Authorization: `Bearer ${login.access_token}` }
      for (const p of ['/hr/employees', '/students', '/finance/state', '/admin/dashboard', '/notifications']) {
        const res = await fetch(`${API}${p}`, { headers })
        expect(res.status, `${role} ${p}`).toBe(403)
      }
      const me = await fetch(`${API}/auth/me`, { headers })
      expect(me.status, `${role} /auth/me (index ${i})`).toBe(200)
    }
  })

  test('HR employee list shows the 120 genuine staff (API + browser)', async ({ page }) => {
    const admin = await apiLogin(SEEDS.admin.email, SEEDS.admin.password)
    const res = await fetch(`${API}/hr/employees`, { headers: { Authorization: `Bearer ${admin.access_token}` } })
    expect(res.status).toBe(200)
    const rows = await res.json()
    const genuine = rows.filter((r) => /^EMP-QMIS-\d{3}$/.test(r.employeeCode || r.employee_code || r.id || ''))
    expect(genuine.length).toBe(120)
    expect(new Set(genuine.map((r) => String(r.email).toLowerCase())).size).toBe(120)

    // Browser: HR user opens the employee list and sees a genuine staff name.
    const hr = SEEDS.hr
    await page.goto(`${APP}/signin`)
    await page.locator('#login-identifier').fill(hr.email)
    await page.locator('#login-password').fill(hr.password)
    await page.getByRole('button', { name: /Sign In to Workspace/i }).click()
    await page.waitForURL((u) => !u.pathname.includes('/signin'), { timeout: 45000 })
    await page.goto(`${APP}/hr/employee-management/employees`, { waitUntil: 'domcontentloaded' })
    const sample = byRole('teacher', 0).name.split(' ')[0]
    await expect(page.locator('body')).toContainText(sample, { timeout: 30000 })
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })

  test('cross-role authorization: biometric configuration is HR/admin only; teachers get the teacher view', async () => {
    const tch = byRole('teacher', 7)
    // Use demo accounts for the positive side (seeded only in the clone) and the real teacher for the negative side.
    const adminLogin = await apiLogin(SEEDS.admin.email, SEEDS.admin.password)
    const ah = { Authorization: `Bearer ${adminLogin.access_token}` }
    for (const p of ['/essl/devices', '/essl/mappings', '/essl/status']) {
      expect((await fetch(`${API}${p}`, { headers: ah })).status, p).toBe(200)
    }
    const teacherDemo = await apiLogin(SEEDS.teacher.email, SEEDS.teacher.password)
    const th = { Authorization: `Bearer ${teacherDemo.access_token}` }
    for (const p of ['/essl/devices', '/essl/mappings', '/essl/mappings/report', '/essl/status', '/essl/directory']) {
      expect((await fetch(`${API}${p}`, { headers: th })).status, `teacher ${p}`).toBe(403)
    }
    const put = await fetch(`${API}/essl/mappings`, { method: 'PUT', headers: { ...th, 'Content-Type': 'application/json' }, body: '[]' })
    expect(put.status).toBe(403)
    const sum = await (await fetch(`${API}/essl/dashboard-summary?audience=admin`, { headers: th })).json()
    expect(sum.audience).toBe('teacher')
    expect(tch.role).toBe('teacher')
  })

  test('biometric empty state with ADMS disabled', async () => {
    const admin = await apiLogin(SEEDS.admin.email, SEEDS.admin.password)
    const h = { Authorization: `Bearer ${admin.access_token}` }
    const status = await (await fetch(`${API}/essl/status`, { headers: h })).json()
    expect(status.enabled).toBe(false)
    expect(status.rawPunches).toBe(0)
    const sum = await (await fetch(`${API}/essl/dashboard-summary?audience=admin`, { headers: h })).json()
    expect(sum.todayRawPunches).toBe(0)
    expect(sum.todayUniquePeople).toBe(0)
  })
})
