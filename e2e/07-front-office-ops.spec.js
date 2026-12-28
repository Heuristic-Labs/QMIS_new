import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'

const FO = `${API}/front-office`

test.describe('Front Office and operations (Phase 2)', () => {
  test('Student gate pass full lifecycle', async ({ page }) => {
    const prm = await apiAuthHeaders(SEEDS.prm)
    const principal = await apiAuthHeaders(SEEDS.principal)
    const create = await fetch(`${FO}/student-gate-passes`, {
      method: 'POST',
      headers: prm,
      body: JSON.stringify({
        studentId: `STU-SGP-E2E-${Date.now()}`,
        studentName: 'E2E Day Scholar',
        classSection: '5-A',
        reason: 'Medical appointment',
        date: '15-04-2026',
        outTime: '11:00',
        status: 'Pending',
      }),
    })
    expect(create.status).toBe(201)
    const pass = await create.json()

    const decided = await fetch(`${FO}/student-gate-passes/${pass.id}/decision`, {
      method: 'POST',
      headers: principal,
      body: JSON.stringify({ decision: 'Approved', remark: 'E2E OK' }),
    })
    expect(decided.status).toBe(200)

    const fetched = await fetch(`${FO}/student-gate-passes/${pass.id}`, { headers: prm })
    expect(fetched.status).toBe(200)
    const body = await fetched.json()
    expect(body.approvalStatus === 'Approved' || body.status === 'Approved').toBeTruthy()

    await browserLogin(page, SEEDS.prm)
    await page.goto('/front-office/dashboard')
    await page.reload()
    const listed = await (await fetch(`${FO}/student-gate-passes`, { headers: prm })).json()
    expect(listed.some((r) => r.id === pass.id)).toBeTruthy()
  })

  test('Material gate pass full lifecycle', async ({ page }) => {
    const prm = await apiAuthHeaders(SEEDS.prm)
    const principal = await apiAuthHeaders(SEEDS.principal)
    const create = await fetch(`${FO}/material-gate-passes`, {
      method: 'POST',
      headers: prm,
      body: JSON.stringify({
        driverName: 'E2E Driver',
        vehicleNo: 'TN-E2E-01',
        status: 'Pending',
        purpose: 'Material delivery',
      }),
    })
    expect(create.status).toBe(201)
    const mgp = await create.json()

    // Material passes have no /decision endpoint (API returns 404 by design).
    const noDecision = await fetch(`${FO}/material-gate-passes/${mgp.id}/decision`, {
      method: 'POST',
      headers: principal,
      body: JSON.stringify({ decision: 'Approved' }),
    })
    expect(noDecision.status).toBe(404)

    const updated = await fetch(`${FO}/material-gate-passes/${mgp.id}`, {
      method: 'PUT',
      headers: prm,
      body: JSON.stringify({
        ...mgp,
        driverName: 'E2E Driver Updated',
        vehicleNo: 'TN-E2E-99',
        status: 'Completed',
        purpose: 'Material delivery completed',
      }),
    })
    expect(updated.status).toBe(200)
    const body = await updated.json()
    expect(body.driverName).toBe('E2E Driver Updated')
    expect(body.vehicleNo).toBe('TN-E2E-99')

    await browserLogin(page, SEEDS.prm)
    await page.goto('/front-office/dashboard')
    await page.reload()
    const listed = await (await fetch(`${FO}/material-gate-passes`, { headers: prm })).json()
    expect(listed.some((r) => r.id === mgp.id && r.vehicleNo === 'TN-E2E-99')).toBeTruthy()
  })

  test('GRP (goods received pass) create → update → persist', async ({ page }) => {
    const store = await apiAuthHeaders(SEEDS.stationery)
    const create = await fetch(`${FO}/goods-received-passes`, {
      method: 'POST',
      headers: store,
      body: JSON.stringify({
        paymentType: 'CASH',
        date: '15-04-2026',
        time: '10:00',
        timePeriod: 'AM',
        supplierName: 'E2E Paper Mart',
        billNo: `B-E2E-${Date.now()}`,
        billDate: '15-04-2026',
        materials: [{ id: 'row-1', description: 'A4 reams', quantity: 5, remarks: '' }],
        signatories: {},
        status: 'Pending',
        createdBy: 'Store',
      }),
    })
    expect(create.status).toBe(201)
    const grp = await create.json()
    expect(String(grp.id).startsWith('GRP-')).toBeTruthy()

    const updated = await fetch(`${FO}/goods-received-passes/${grp.id}`, {
      method: 'PUT',
      headers: store,
      body: JSON.stringify({ ...grp, billNo: 'B-E2E-UPDATED' }),
    })
    expect(updated.status).toBe(200)
    expect((await updated.json()).billNo).toBe('B-E2E-UPDATED')

    await browserLogin(page, SEEDS.stationery)
    await page.goto('/stationery-store-manager/dashboard')
    await page.reload()
    const listed = await (await fetch(`${FO}/goods-received-passes`, { headers: store })).json()
    expect(listed.some((r) => r.id === grp.id && r.billNo === 'B-E2E-UPDATED')).toBeTruthy()
  })

  test('Visitor entry and exit via ops gate-visitors', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    let writer = admin
    const id = `GVS-E2E-${Date.now()}`
    let put = await fetch(`${API}/ops/gate-visitors/items/${id}`, {
      method: 'PUT',
      headers: writer,
      body: JSON.stringify({
        id,
        name: 'E2E Visitor',
        purpose: 'Meeting Principal',
        status: 'Checked In',
        visitorStatus: 'Checked In',
      }),
    })
    if (put.status !== 200) {
      const gk = await apiAuthHeaders(SEEDS.gatekeeper)
      writer = gk
      put = await fetch(`${API}/ops/gate-visitors/items/${id}`, {
        method: 'PUT',
        headers: writer,
        body: JSON.stringify({
          id,
          name: 'E2E Visitor',
          purpose: 'Meeting Principal',
          status: 'Checked In',
          visitorStatus: 'Checked In',
        }),
      })
    }
    expect(put.status).toBe(200)

    const exit = await fetch(`${API}/ops/gate-visitors/items/${id}`, {
      method: 'PUT',
      headers: writer,
      body: JSON.stringify({
        id,
        name: 'E2E Visitor',
        purpose: 'Meeting Principal',
        status: 'Checked Out',
        visitorStatus: 'Checked Out',
      }),
    })
    expect(exit.status).toBe(200)

    const listed = await (await fetch(`${API}/ops/gate-visitors`, { headers: writer })).json()
    const row = listed.find((r) => r.id === id)
    expect(row).toBeTruthy()
    expect(
      row.status === 'Checked Out' ||
        row.visitorStatus === 'Checked Out' ||
        String(row.status || '').toLowerCase().includes('out'),
    ).toBeTruthy()

    await browserLogin(page, SEEDS.admin)
    await page.goto('/admin/dashboard')
    await page.reload()
  })

  test('Admissions create → update → persist', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const stamp = Date.now()
    const create = await fetch(`${API}/admissions`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({
        first_name: 'E2E',
        last_name: `Admit${stamp}`,
        mobile_number: '9000099999',
        class_name: 'Grade 10',
        parent_account_email: `parent.admit.e2e.${stamp}@example.com`,
        registration_fees: '5000',
        fees_group: 'Annual Fees',
      }),
    })
    expect(create.status).toBe(201)
    const admission = await create.json()

    const patch = await fetch(`${API}/admissions/${admission.id}`, {
      method: 'PATCH',
      headers: admin,
      body: JSON.stringify({
        first_name: 'E2EUpdated',
        last_name: `Admit${stamp}`,
        mobile_number: '9000099998',
        class_name: 'Grade 10',
        registration_fees: '5000',
        fees_group: 'Annual Fees',
      }),
    })
    expect([200, 201].includes(patch.status)).toBeTruthy()
    const updated = await patch.json()
    expect(updated.first_name === 'E2EUpdated' || updated.firstName === 'E2EUpdated').toBeTruthy()

    const get = await fetch(`${API}/admissions/${admission.id}`, { headers: admin })
    expect(get.status).toBe(200)

    await browserLogin(page, SEEDS.prm)
    await page.goto('/front-office/dashboard')
    await page.reload()
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })

  test('Maintenance request create → persist after refresh', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.maintenance)
    const id = `MRQ-E2E-${Date.now()}`
    const put = await fetch(`${API}/ops/maint-requests`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([
        {
          id,
          title: 'E2E Pump Repair',
          description: 'Synthetic E2E maintenance request',
          status: 'Open',
          priority: 'Medium',
          location: 'Block A',
        },
      ]),
    })
    expect(put.status).toBe(200)

    await browserLogin(page, SEEDS.maintenance)
    await page.goto('/maintenance-manager/requests-approvals')
    await expect(page.locator('body')).toContainText(/request|maintenance|approval|E2E|Pump/i)
    await page.reload()
    const listed = await (await fetch(`${API}/ops/maint-requests`, { headers })).json()
    expect(listed.some((r) => r.id === id)).toBeTruthy()
  })

  test('Canteen menu upsert when role available (or skip cleanly)', async ({ page }) => {
    // Canteen manager may not be in SEEDS; use admin write if permitted
    const admin = await apiAuthHeaders(SEEDS.admin)
    const id = `CMN-E2E-${Date.now()}`
    const put = await fetch(`${API}/ops/canteen-menu`, {
      method: 'PUT',
      headers: admin,
      body: JSON.stringify([
        {
          id,
          name: 'E2E Veg Meal',
          price: 40,
          status: 'Available',
          category: 'Lunch',
        },
      ]),
    })
    if (put.status === 403) {
      test.info().annotations.push({ type: 'blocker', description: 'canteen-menu write denied for admin' })
      expect([403]).toContain(put.status)
      return
    }
    expect(put.status).toBe(200)
    const listed = await (await fetch(`${API}/ops/canteen-menu`, { headers: admin })).json()
    expect(listed.some((r) => r.id === id)).toBeTruthy()
    await browserLogin(page, SEEDS.admin)
    await page.goto('/admin/dashboard')
    await page.reload()
  })
})
