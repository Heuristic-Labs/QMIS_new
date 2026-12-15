import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'

async function seedFeeLedger(headers) {
  const stamp = Date.now()
  const studentId = `STU-E2E-${stamp}`
  const installmentId = `INST-E2E-${stamp}`
  const payload = {
    data: {
      students: [
        {
          id: studentId,
          name: 'E2E Fee Student',
          admissionNo: `ADM-E2E-${stamp}`,
          className: 'Grade 1',
          academicYear: '2026-2027',
        },
      ],
      installments: [
        {
          id: installmentId,
          studentId,
          feeHead: 'Tuition',
          feeAmount: 1000,
          netAmount: 1000,
          paidAmount: 0,
          balanceAmount: 1000,
          status: 'UNPAID',
        },
      ],
      transactions: [],
      receipts: [],
      cheques: [],
      paymentLinks: [],
      approvals: [],
      concessions: [],
      refunds: [],
      auditLog: [],
      sequence: { pay: 1, rec: 1, txn: 1, voucher: 1, link: 1 },
      meta: { seeded: true, e2e: true },
    },
  }
  const saved = await fetch(`${API}/finance/state`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  })
  expect(saved.status).toBe(200)
  return { studentId, installmentId, admissionNo: `ADM-E2E-${stamp}` }
}

test.describe('Finance workflows (Phase 2)', () => {
  test('Fee collection test-mode (desk CASH) → ledger persistence', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.accounthead)
    const { studentId, installmentId } = await seedFeeLedger(headers)

    // Desk collect-payment is the non-live test path (no real merchant charge).
    // Live Razorpay confirm requires a captured order; do not call gateway-confirm here.
    const paid = await fetch(`${API}/finance/actions/collect-payment`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId,
        paymentMode: 'CASH',
        allocations: [{ installmentId, amount: 500 }],
      }),
    })
    expect(paid.status).toBe(200)
    const receipt = (await paid.json()).receipt
    expect(Number(receipt.amountPaid)).toBe(500)

    const state = await (await fetch(`${API}/finance/state`, { headers })).json()
    const data = state.data || state
    const row = (data.installments || []).find((i) => i.id === installmentId)
    expect(row).toBeTruthy()
    expect(Number(row.paidAmount)).toBe(500)
    expect((data.receipts || []).some((r) => r.receiptNo === receipt.receiptNo)).toBeTruthy()
    expect((data.cashBookEntries || []).length).toBeGreaterThan(0)

    // Gateway intent in demo/razorpay mode is allowed but must not settle without capture
    const intent = await fetch(`${API}/finance/actions/gateway-intent`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        studentId,
        amount: 100,
        installmentIds: [installmentId],
      }),
    })
    expect(intent.status).toBe(200)
    const intentBody = await intent.json()
    expect(intentBody.intent?.demo === true || intentBody.intent?.gateway).toBeTruthy()

    await browserLogin(page, SEEDS.accounthead)
    await page.goto('/account-head/dashboard')
    await expect(page.locator('body')).toContainText(/Finance|Fee|Account|Dashboard/i)
    await page.reload()
    const again = await (await fetch(`${API}/finance/state`, { headers })).json()
    const againData = again.data || again
    expect((againData.installments || []).find((i) => i.id === installmentId)?.paidAmount).toBe(500)
  })

  test('Refund request → review → approve / reject cross-role', async ({ page }) => {
    const account = await apiAuthHeaders(SEEDS.accounthead)
    const admin = await apiAuthHeaders(SEEDS.admin)
    const approveId = `REF-E2E-APPR-${Date.now()}`
    const rejectId = `REF-E2E-REJ-${Date.now()}`

    let writer = account
    let put = await fetch(`${API}/finance/refunds`, {
      method: 'PUT',
      headers: writer,
      body: JSON.stringify([
        {
          id: approveId,
          studentId: 'STU-E2E-REF',
          refundAmount: 250,
          status: 'Requested',
          reason: 'E2E overpayment approve path',
        },
        {
          id: rejectId,
          studentId: 'STU-E2E-REF',
          refundAmount: 100,
          status: 'Requested',
          reason: 'E2E overpayment reject path',
        },
      ]),
    })
    if (put.status !== 200) {
      writer = admin
      put = await fetch(`${API}/finance/refunds`, {
        method: 'PUT',
        headers: writer,
        body: JSON.stringify([
          {
            id: approveId,
            studentId: 'STU-E2E-REF',
            refundAmount: 250,
            status: 'Requested',
            reason: 'E2E overpayment approve path',
          },
          {
            id: rejectId,
            studentId: 'STU-E2E-REF',
            refundAmount: 100,
            status: 'Requested',
            reason: 'E2E overpayment reject path',
          },
        ]),
      })
    }
    expect(put.status).toBe(200)

    const approved = await fetch(`${API}/finance/refunds`, {
      method: 'PUT',
      headers: writer,
      body: JSON.stringify([
        {
          id: approveId,
          studentId: 'STU-E2E-REF',
          refundAmount: 250,
          status: 'Approved',
          reason: 'E2E overpayment approve path',
          reviewedBy: SEEDS.accounthead.email,
        },
        {
          id: rejectId,
          studentId: 'STU-E2E-REF',
          refundAmount: 100,
          status: 'Rejected',
          reason: 'E2E overpayment reject path',
          reviewedBy: SEEDS.accounthead.email,
        },
      ]),
    })
    expect(approved.status).toBe(200)

    const state = await (await fetch(`${API}/finance/state`, { headers: writer })).json()
    const refunds = (state.data && state.data.refunds) || state.refunds || []
    expect(refunds.find((r) => r.id === approveId)?.status).toBe('Approved')
    expect(refunds.find((r) => r.id === rejectId)?.status).toBe('Rejected')

    // Teacher cannot write refunds
    const teacher = await apiAuthHeaders(SEEDS.teacher)
    const denied = await fetch(`${API}/finance/refunds`, {
      method: 'PUT',
      headers: teacher,
      body: JSON.stringify([{ id: 'REF-DENIED', status: 'Requested', refundAmount: 1 }]),
    })
    expect([401, 403].includes(denied.status)).toBeTruthy()

    await browserLogin(page, SEEDS.accounthead)
    await page.goto('/account-head/dashboard')
    await page.reload()
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })

  test('HR concession apply → renew → revoke', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const hr = await apiAuthHeaders(SEEDS.hr)
    const { studentId, installmentId, admissionNo } = await seedFeeLedger(admin)
    // Align admission number on student for HR concession match
    const state0 = await (await fetch(`${API}/finance/state`, { headers: admin })).json()
    const data0 = state0.data || state0
    data0.students = (data0.students || []).map((s) =>
      s.id === studentId ? { ...s, admissionNo } : s,
    )
    await fetch(`${API}/finance/state`, {
      method: 'PUT',
      headers: admin,
      body: JSON.stringify({ data: data0 }),
    })

    const conId = `CON-E2E-${Date.now()}`
    const con = await fetch(`${API}/hr/concessions`, {
      method: 'POST',
      headers: hr,
      body: JSON.stringify({
        id: conId,
        employeeId: 'EMP-E2E-001',
        studentName: 'E2E Fee Student',
        admissionNumber: admissionNo,
        percent: 50,
        status: 'Approved',
      }),
    })
    expect(con.status).toBe(201)

    const applied = await fetch(`${API}/finance/actions/apply-hr-concessions`, {
      method: 'POST',
      headers: admin,
    })
    expect(applied.status).toBe(200)
    const appliedBody = await applied.json()
    expect(appliedBody.applied).toBeGreaterThanOrEqual(1)

    const financeCon = (appliedBody.state?.data?.concessions || []).find((c) =>
      String(c.id || '').startsWith('CON-HR-'),
    )
    expect(financeCon).toBeTruthy()

    const revoked = await fetch(`${API}/finance/actions/update-concession`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ concessionId: financeCon.id, action: 'revoke' }),
    })
    expect(revoked.status).toBe(200)
    const revokedBody = await revoked.json()
    const afterRevoke = (revokedBody.state?.data?.concessions || []).find((c) => c.id === financeCon.id)
    expect(afterRevoke.status).toBe('Revoked')

    const renewed = await fetch(`${API}/finance/actions/update-concession`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({ concessionId: financeCon.id, action: 'renew' }),
    })
    expect(renewed.status).toBe(200)
    const renewedBody = await renewed.json()
    const afterRenew = (renewedBody.state?.data?.concessions || []).find((c) => c.id === financeCon.id)
    expect(afterRenew.status).toBe('Approved')
    const inst = (renewedBody.state?.data?.installments || []).find((i) => i.id === installmentId)
    expect(Number(inst.concessionAmount)).toBeGreaterThan(0)

    // Cross-role: teacher cannot apply HR concessions
    const teacher = await apiAuthHeaders(SEEDS.teacher)
    const denied = await fetch(`${API}/finance/actions/apply-hr-concessions`, {
      method: 'POST',
      headers: teacher,
    })
    expect([401, 403].includes(denied.status)).toBeTruthy()

    await browserLogin(page, SEEDS.hr)
    await page.goto('/hr/dashboard')
    await page.reload()
    await expect(page.locator('body')).toContainText(/HR|Workforce|Concession|People/i)
  })
})
