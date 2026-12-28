import { test, expect } from '@playwright/test'
import { API, SEEDS, apiAuthHeaders, apiLogin, browserLogin } from './helpers/auth.js'

const PASSWORD = 'Portal-Test-2026'

async function post(path, headers, body) {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
  expect(res.ok, await res.clone().text()).toBeTruthy()
  return res.json()
}

async function createAdmission(admin, className) {
  const stamp = String(Date.now()).slice(-8)
  const { id } = await post('/admissions', admin, {
    first_name: `PortalE2E${stamp}`,
    mobile_number: `90${stamp}`,
    class_name: className,
    registration_fees: '1000',
    fees_group: 'Annual Fees',
  })
  return id
}

async function enroll(admin, finance, className) {
  const id = await createAdmission(admin, className)
  await post(`/admissions/${id}/fee-waiver`, finance, { reason: 'E2E test' })
  await post(`/admissions/${id}/enroll`, admin, {})
  return id
}

const stage = (page, name) => page.getByRole('list', { name: 'Admission stages' }).getByRole('button', { name: new RegExp(name) })

test.describe('Portal logins after enrolment', () => {
  test('Front office adds missing parent and student logins', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const finance = await apiAuthHeaders(SEEDS.accounthead)
    const id = await enroll(admin, finance, 'Grade 8')
    const parent = `parent.${id.slice(0, 8)}@example.com`
    const student = `student.${id.slice(0, 8)}@example.com`

    await browserLogin(page, SEEDS.prm)
    await page.goto(`/front-office/admission-list/edit/${id}`)
    await expect(page.getByRole('heading', { name: 'Enrolled admission' })).toBeVisible()
    await expect(page.locator('fieldset input').first()).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Discard draft' })).toHaveCount(0)

    await stage(page, 'Account').click()
    const add = page.getByRole('button', { name: 'Add login' })
    await add.click()
    await expect(page.getByRole('alert')).toHaveText('Enter a parent or student login email.')

    await page.locator('#parentPortalEmail').pressSequentially(parent)
    await expect(page.locator('#parentPortalEmail')).toHaveValue(parent)
    await add.click()
    await expect(page.getByRole('alert')).toContainText('Parent password is required')

    await page.locator('#parentPortalPassword').fill(PASSWORD)
    await page.locator('#studentPortalEmail').pressSequentially(student)
    await page.locator('#studentPortalPassword').fill(PASSWORD)
    await add.click()
    await expect(page.getByText('Portal login created.')).toBeVisible()
    await expect(page.locator('#parentPortalEmail')).toHaveValue(parent)
    await expect(page.locator('#parentPortalEmail')).toHaveAttribute('readonly', '')
    await expect(page.locator('#studentPortalEmail')).toHaveValue(student)
    await expect(add).toHaveCount(0)

    expect((await apiLogin(parent, PASSWORD)).access_token).toBeTruthy()
    expect((await apiLogin(student, PASSWORD)).access_token).toBeTruthy()

    await page.reload()
    await stage(page, 'Account').click()
    await expect(page.locator('#parentPortalEmail')).toHaveValue(parent)
    await expect(page.locator('#studentPortalEmail')).toHaveValue(student)

    await stage(page, 'Fees').click()
    await expect(page.getByRole('button', { name: 'Update admission' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Back to admission list' }).click()
    await expect(page).toHaveURL(/\/front-office\/admission-list$/)
  })

  test('Admin links a junior sibling to an existing parent login', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const finance = await apiAuthHeaders(SEEDS.accounthead)
    const id = await enroll(admin, finance, 'Grade 3')

    await browserLogin(page, SEEDS.admin)
    await page.goto(`/admin/front-office/add-admission/${id}`)
    await stage(page, 'Account').click()
    await expect(page.locator('#parentPortalEmail')).toBeEditable()
    await expect(page.locator('#studentPortalEmail')).toHaveCount(0)
    await page.locator('#parentPortalEmail').fill(SEEDS.parent.email)
    await page.getByRole('button', { name: 'Add login' }).click()
    await expect(page.getByText('Linked to the existing parent login.')).toBeVisible()
    await expect(page.locator('#parentPortalEmail')).toHaveAttribute('readonly', '')
  })

  test('Admissions that are not enrolled keep the normal form', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const id = await createAdmission(admin, 'Grade 8')

    await browserLogin(page, SEEDS.prm)
    await page.goto(`/front-office/admission-list/edit/${id}`)
    await expect(page.getByRole('heading', { name: 'Edit admission' })).toBeVisible()
    await stage(page, 'Account').click()
    await expect(page.locator('#parentAccountEmail')).toBeEditable()
    await expect(page.locator('#parentPortalEmail')).toHaveCount(0)
    await stage(page, 'Fees').click()
    await expect(page.getByRole('button', { name: 'Update admission' })).toBeVisible()

    await page.goto('/front-office/add-admission')
    await expect(page.getByRole('heading', { name: 'New admission' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Save and finish later' })).toBeVisible()
  })
})
