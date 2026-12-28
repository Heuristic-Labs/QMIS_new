import { test, expect } from '@playwright/test'
import { API, SEEDS, browserLogin, apiAuthHeaders } from './helpers/auth.js'
import {
  ensureAcademicMasters,
  ensureTeacherE2EAllocations,
  futureRange,
} from './helpers/seed.js'

test.describe('Academic workflows (Phase 2)', () => {
  let teacherName = 'Priya Menon'

  test.beforeAll(async () => {
    await ensureAcademicMasters()
    const teacher = await ensureTeacherE2EAllocations()
    teacherName = teacher.name
  })

  test('Timetable create → save → refresh → edit → verify', async ({ page }) => {
    const { ensureClassSection } = await import('./helpers/seed.js')
    const stamp = Date.now()
    const className = `E2E TT ${stamp}`
    await ensureClassSection(className, 'A')
    // Teacher allocation must include this class for subject/teacher validation
    const teacher = await (await import('./helpers/seed.js')).resolveTeacherOption()
    const principalHeaders = await apiAuthHeaders(SEEDS.principal)
    const allocGet = await (await fetch(`${API}/academics/teacher-allocations`, { headers: principalHeaders })).json()
    const existing = Array.isArray(allocGet) ? allocGet : []
    const seedRow = existing.find((r) => r.email === SEEDS.teacher.email) || {
      employeeId: SEEDS.teacher.email,
      email: SEEDS.teacher.email,
      name: teacher.name,
      status: 'Active',
      teachingClasses: [],
      subjects: ['English'],
      mappings: [],
    }
    seedRow.teachingClasses = [...new Set([...(seedRow.teachingClasses || []), className])]
    seedRow.subjects = [...new Set([...(seedRow.subjects || []), 'English'])]
    seedRow.mappings = [
      ...(seedRow.mappings || []).filter((m) => m.className !== className),
      {
        id: `MAP-TT-${stamp}`,
        className,
        section: 'A',
        subject: 'English',
        teacherUserId: teacher.user_id,
        teacher: teacher.name,
      },
    ]
    const allocPut = await fetch(`${API}/academics/teacher-allocations`, {
      method: 'PUT',
      headers: principalHeaders,
      body: JSON.stringify([
        ...existing.filter((r) => r.email !== SEEDS.teacher.email),
        seedRow,
      ]),
    })
    expect(allocPut.status).toBe(200)

    const headers = principalHeaders
    const id = `CTT-E2E-${stamp}`
    const prior = await (await fetch(`${API}/academics/class-timetables`, { headers })).json()
    // Unique slot per run so teacher double-booking and TT-04 do not collide across E2E rows.
    const minute = String(stamp % 50).padStart(2, '0')
    const startTime = `07:${minute}`
    const endMinute = String((stamp % 50) + 5).padStart(2, '0')
    const endTime = `07:${endMinute}`
    const nextRow = {
      id,
      className,
      section: 'A',
      academicYear: '2026-2027',
      term: 'Term 1',
      submittedDate: '15-04-2026',
      approvalStatus: 'Pending',
      timelines: [
        {
          id: 'TL-E2E-1',
          periodNumber: String(1 + (stamp % 7)),
          day: 'Saturday',
          subject: 'English',
          teacher: teacher.name,
          startTime,
          endTime,
        },
      ],
    }
    // Drop prior synthetic E2E TT rows so teacher/slot conflicts do not accumulate on the shared DB.
    const retained = prior.filter(
      (r) => r.id !== id && !String(r.className || '').startsWith('E2E TT '),
    )
    const put = await fetch(`${API}/academics/class-timetables`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([...retained, nextRow]),
    })
    if (put.status !== 200) throw new Error(`timetable create ${put.status}: ${await put.text()}`)

    let listed = await (await fetch(`${API}/academics/class-timetables`, { headers })).json()
    expect(listed.some((r) => r.id === id)).toBeTruthy()

    await browserLogin(page, SEEDS.principal)
    await page.goto('/principal/class-timetable')
    await expect(page.locator('body')).toContainText(/timetable|Class|E2E/i)

    const edited = await fetch(`${API}/academics/class-timetables`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(
        listed.map((r) => (r.id === id ? { ...r, term: 'Term 2' } : r)),
      ),
    })
    if (edited.status !== 200) throw new Error(`timetable edit ${edited.status}: ${await edited.text()}`)
    listed = await (await fetch(`${API}/academics/class-timetables`, { headers })).json()
    const row = listed.find((r) => r.id === id)
    expect(row).toBeTruthy()
    expect(row.term).toBe('Term 2')

    await page.goto('/principal/class-timetable')
    await expect(page.locator('body')).not.toContainText('Something went wrong')
  })

  test('Lesson plan create → submit → reopen → verify', async ({ page }) => {
    const headers = await apiAuthHeaders(SEEDS.teacher)
    // Unique month key avoids 409 on class/subject/month uniqueness
    const stamp = Date.now()
    const month = `${2100 + (stamp % 50)}-${String((stamp % 12) + 1).padStart(2, '0')}`
    const create = await fetch(`${API}/lesson-plans`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        className: 'Grade 5',
        section: 'A',
        subject: 'Mathematics',
        month,
        title: `E2E Fractions ${stamp}`,
        content: { weeks: [{ week: 1, topic: 'Halves' }] },
      }),
    })
    expect(create.status).toBe(201)
    const plan = await create.json()
    expect(plan.status).toBe('draft')

    const submit = await fetch(`${API}/lesson-plans/${plan.id}/submit`, {
      method: 'POST',
      headers,
    })
    expect(submit.status).toBe(200)
    const submitted = await submit.json()
    expect(submitted.status).toBe('submitted')

    const reopen = await fetch(`${API}/lesson-plans/${plan.id}`, { headers })
    expect(reopen.status).toBe(200)
    expect((await reopen.json()).title).toContain('E2E Fractions')

    await browserLogin(page, SEEDS.teacher)
    await page.goto('/teacher/lesson-plan-approval')
    await page.reload()
    await expect(page.locator('body')).toContainText(/lesson|plan|submit|E2E|Mathematics/i)
  })

  test('Enterprise exam create → persist → reopen', async ({ page }) => {
    const principal = await apiAuthHeaders(SEEDS.principal)
    const { startDate, endDate } = futureRange(70, 3)
    const name = `E2E MIDTERM Grade 10 ${Date.now()}`
    const create = await fetch(`${API}/exams`, {
      method: 'POST',
      headers: principal,
      body: JSON.stringify({
        name,
        examType: 'MIDTERM',
        className: 'Grade 10',
        startDate,
        endDate,
      }),
    })
    expect(create.status).toBe(201)
    const exam = await create.json()

    const get = await fetch(`${API}/exams/${exam.id}`, { headers: principal })
    expect(get.status).toBe(200)
    expect((await get.json()).name).toBe(name)

    const listed = await (await fetch(`${API}/exams`, { headers: principal })).json()
    expect(listed.some((e) => e.id === exam.id)).toBeTruthy()

    await browserLogin(page, SEEDS.principal)
    await page.goto('/principal/examination-timetable')
    await expect(page.locator('body')).toContainText(/exam|timetable|schedule/i)
    await page.reload()
    const again = await fetch(`${API}/exams/${exam.id}`, { headers: principal })
    expect(again.status).toBe(200)
  })

  test('Marks entry → save → refresh → verify (approved exam path)', async ({ page }) => {
    const admin = await apiAuthHeaders(SEEDS.admin)
    const principal = await apiAuthHeaders(SEEDS.principal)
    const director = await apiAuthHeaders(SEEDS.director)
    const teacher = await apiAuthHeaders(SEEDS.teacher)
    const stamp = Date.now()
    const className = 'Grade 10'
    const parentEmail = `parent.marks.e2e.${stamp}@example.com`

    const enquiry = await fetch(`${API}/admissions/enquiries`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({
        name: `Marks E2E ${stamp}`,
        mobile_number: '9888812345',
        class_name: className,
        email: parentEmail,
      }),
    })
    expect(enquiry.status).toBe(201)
    const enquiryId = (await enquiry.json()).id
    const converted = await fetch(`${API}/admissions/enquiries/${enquiryId}/convert`, {
      method: 'POST',
      headers: admin,
    })
    expect(converted.status).toBe(200)
    const admissionId = (await converted.json()).id
    const patched = await fetch(`${API}/admissions/${admissionId}`, {
      method: 'PATCH',
      headers: admin,
      body: JSON.stringify({
        first_name: 'Marks',
        last_name: `E2E${stamp}`,
        mobile_number: '9888812345',
        class_name: className,
        parent_account_email: parentEmail,
        registration_fees: '5000',
        fees_group: 'Annual Fees',
      }),
    })
    expect(patched.status).toBe(200)
    const waived = await fetch(`${API}/admissions/${admissionId}/fee-waiver`, {
      method: 'POST',
      headers: await apiAuthHeaders(SEEDS.accounthead),
      body: JSON.stringify({ reason: 'E2E enrolment' }),
    })
    expect(waived.status).toBe(200)
    const enrolled = await fetch(`${API}/admissions/${admissionId}/enroll`, {
      method: 'POST',
      headers: admin,
      body: JSON.stringify({
        parent_account_email: parentEmail,
        parent_account_password: 'Parent-E2E-2026',
      }),
    })
    expect(enrolled.status).toBe(200)
    const studentId = String((await enrolled.json()).student_id)

    const sections = await (
      await fetch(`${API}/masters/sections`, { headers: admin })
    ).json()
    const classes = await (await fetch(`${API}/masters/classes`, { headers: admin })).json()
    const classRow = classes.find((c) => c.name === className)
    const section = sections.find(
      (s) => s.classId === classRow?.id || s.class_id === classRow?.id,
    )
    if (section?.id) {
      const placed = await fetch(`${API}/students/${studentId}/place`, {
        method: 'POST',
        headers: principal,
        body: JSON.stringify({ sectionId: section.id }),
      })
      expect([200, 201].includes(placed.status)).toBeTruthy()
    }

    const { startDate, endDate } = futureRange(80, 4)
    const examCreate = await fetch(`${API}/exams`, {
      method: 'POST',
      headers: principal,
      body: JSON.stringify({
        name: `E2E Marks Exam ${stamp}`,
        examType: 'CA',
        className,
        startDate,
        endDate,
      }),
    })
    expect(examCreate.status).toBe(201)
    const exam = await examCreate.json()
    const submitted = await fetch(`${API}/exams/${exam.id}/submit`, {
      method: 'POST',
      headers: principal,
    })
    expect(submitted.status).toBe(200)
    const subBody = await submitted.json()
    const decided = await fetch(`${API}/approvals/${subBody.approvalId}/decide`, {
      method: 'POST',
      headers: director,
      body: JSON.stringify({ decision: 'approve' }),
    })
    expect(decided.status).toBe(200)

    const batch = await fetch(`${API}/marks-batches`, {
      method: 'POST',
      headers: teacher,
      body: JSON.stringify({
        examId: exam.id,
        subject: 'Mathematics',
        maxMarks: 50,
        entries: [{ studentId, marks: 42 }],
      }),
    })
    expect(batch.status).toBe(201)
    const batchBody = await batch.json()

    const saved = await fetch(`${API}/marks-batches/${batchBody.id}`, { headers: teacher })
    expect(saved.status).toBe(200)
    const savedBody = await saved.json()
    expect(savedBody.entries?.some((e) => String(e.studentId) === studentId && Number(e.marks) === 42)).toBeTruthy()

    await browserLogin(page, SEEDS.teacher)
    await page.goto('/teacher/student-evaluation/mark-entry')
    await expect(page.locator('body')).toContainText(/mark|exam|entry|evaluation/i)
    await page.reload()
    const again = await fetch(`${API}/marks-batches/${batchBody.id}`, { headers: teacher })
    expect(again.status).toBe(200)
  })

  test('Syllabus and sample questions create → retrieve', async ({ page }) => {
    await ensureTeacherE2EAllocations()
    const headers = await apiAuthHeaders(SEEDS.teacher)
    const sylId = `SYL-E2E-${Date.now()}`
    const sqId = `SQ-E2E-${Date.now()}`
    const priorSyl = await (await fetch(`${API}/academics/syllabus`, { headers })).json()
    const priorSq = await (await fetch(`${API}/academics/sample-questions`, { headers })).json()

    const sylPut = await fetch(`${API}/academics/syllabus`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([
        ...priorSyl.filter((r) => r.id !== sylId),
        {
          id: sylId,
          title: 'E2E Maths Syllabus',
          subject: 'Mathematics',
          className: 'Grade 5',
          section: 'A',
        },
      ]),
    })
    expect(sylPut.status).toBe(200)

    const sqPut = await fetch(`${API}/academics/sample-questions`, {
      method: 'PUT',
      headers,
      body: JSON.stringify([
        ...priorSq.filter((r) => r.id !== sqId),
        {
          id: sqId,
          title: 'E2E Sample Q Set',
          subject: 'Mathematics',
          className: 'Grade 5',
          section: 'A',
        },
      ]),
    })
    expect(sqPut.status).toBe(200)

    const sylGet = await (await fetch(`${API}/academics/syllabus`, { headers })).json()
    const sqGet = await (await fetch(`${API}/academics/sample-questions`, { headers })).json()
    expect(sylGet.some((r) => r.id === sylId)).toBeTruthy()
    expect(sqGet.some((r) => r.id === sqId)).toBeTruthy()

    await browserLogin(page, SEEDS.teacher)
    await page.goto('/teacher/class/syllabus')
    await expect(page.locator('body')).toContainText(/syllabus|Mathematics|E2E|class/i)
    await page.reload()
    await page.goto('/teacher/student-deliverables/sample-questions')
    await expect(page.locator('body')).toContainText(/sample|question|Mathematics|E2E/i)
    await page.reload()

    const sylAgain = await (await fetch(`${API}/academics/syllabus`, { headers })).json()
    expect(sylAgain.some((r) => r.id === sylId)).toBeTruthy()
  })
})
