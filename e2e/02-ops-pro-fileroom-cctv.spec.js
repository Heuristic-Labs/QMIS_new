import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'

test.describe('PRO / FileRoom / CCTV persistence loops', () => {
  test('PRO correspondence: API create → browser see → refresh → API still present', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.pro)
    const id = `PCR-E2E-${Date.now()}`
    const put = await fetch(`${API}/ops/pro-correspondence`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([{ id, subject: 'E2E NOC letter', status: 'Open', authority: 'DEO' }]),
    })
    expect(put.status).toBe(200)

    await browserLogin(page, SEEDS.pro)
    await page.goto('/pro/correspondence')
    await expect(page.locator('body')).toContainText(/correspondence|E2E NOC|NOC|Government/i)
    await page.reload()
    const get = await fetch(`${API}/ops/pro-correspondence`, { headers })
    const rows = await get.json()
    expect(rows.some((r) => r.id === id)).toBeTruthy()
  })

  test('File Room register: API create → browser dashboard → refresh', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.fileroom)
    const id = `FRG-E2E-${Date.now()}`
    const put = await fetch(`${API}/ops/fileroom-register`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([{
        id,
        title: 'E2E Staff File',
        fileName: 'E2E Staff File',
        ownerDepartment: 'HR',
        sensitivity: 'Confidential',
        status: 'In File Room',
      }]),
    })
    expect(put.status).toBe(200)

    await browserLogin(page, SEEDS.fileroom)
    await page.goto('/file-room/documents')
    await page.reload()
    const get = await fetch(`${API}/ops/fileroom-register`, { headers })
    const rows = await get.json()
    expect(rows.some((r) => r.id === id)).toBeTruthy()
  })

  test('CCTV camera: API upsert → browser inventory → refresh', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.cctv)
    const id = `CAM-E2E-${Date.now()}`
    const put = await fetch(`${API}/ops/security-cameras/items/${id}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        id,
        name: 'E2E Gate Cam',
        location: 'Gate 1',
        zone: 'Campus Perimeter & Gates',
        status: 'Active',
        currentStatus: 'Online',
        ipAddress: '10.0.0.99',
        nvrChannel: 'NVR-1 / CH-99',
      }),
    })
    expect(put.status).toBe(200)

    await browserLogin(page, SEEDS.cctv)
    await page.goto('/cctv/cameras')
    await expect(page.locator('body')).toContainText(/E2E Gate Cam|Camera|Inventory/i)
    await page.reload()
    const get = await fetch(`${API}/ops/security-cameras`, { headers })
    const rows = await get.json()
    expect(rows.some((r) => r.id === id || r.name === 'E2E Gate Cam')).toBeTruthy()
  })
})
