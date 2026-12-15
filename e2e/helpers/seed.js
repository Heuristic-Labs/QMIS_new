/** Master / academic seed helpers for Phase-2 E2E (live API). */
import { API, SEEDS, apiAuthHeaders } from './auth.js'

export async function ensureClassSection(className, section = 'A') {
  const headers = await apiAuthHeaders(SEEDS.admin)
  const classesRes = await fetch(`${API}/masters/classes`, { headers })
  const classes = await classesRes.json()
  let row = classes.find((c) => c.name === className)
  if (!row) {
    const created = await fetch(`${API}/masters/classes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: className }),
    })
    if (!created.ok) throw new Error(`create class ${className}: ${created.status} ${await created.text()}`)
    row = await created.json()
  }
  const sectionsRes = await fetch(`${API}/masters/sections?class_id=${row.id}`, { headers })
  const sections = await sectionsRes.json()
  const exists = sections.some((s) => String(s.name || '').toUpperCase() === section.toUpperCase())
  if (!exists) {
    const made = await fetch(`${API}/masters/sections`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ class_id: row.id, name: section }),
    })
    if (![200, 201, 409].includes(made.status)) {
      throw new Error(`create section: ${made.status} ${await made.text()}`)
    }
  }
  return row
}

export async function ensureSubject(name, code) {
  const headers = await apiAuthHeaders(SEEDS.admin)
  const existing = await fetch(`${API}/masters/subjects`, { headers })
  const rows = await existing.json()
  if (rows.some((r) => String(r.name || '').toLowerCase() === name.toLowerCase())) return
  const created = await fetch(`${API}/masters/subjects`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name, code }),
  })
  if (![200, 201].includes(created.status)) {
    throw new Error(`create subject: ${created.status} ${await created.text()}`)
  }
}

export async function ensureAcademicMasters() {
  await ensureClassSection('Grade 9', 'A')
  await ensureClassSection('Grade 10', 'A')
  await ensureClassSection('Grade 5', 'A')
  await ensureClassSection('Class 10', 'A')
  await ensureSubject('Mathematics', 'MAT')
  await ensureSubject('English', 'ENG')
}

export async function resolveTeacherOption(email = SEEDS.teacher.email) {
  const headers = await apiAuthHeaders(SEEDS.admin)
  const options = await (await fetch(`${API}/masters/class-teacher-options`, { headers })).json()
  const row = options.find((o) => o.email === email)
  if (!row) throw new Error(`teacher option missing for ${email}`)
  return row
}

/** Full replace of teacher allocations for seed teacher covering common E2E classes. */
export async function ensureTeacherE2EAllocations() {
  const teacher = await resolveTeacherOption()
  const headers = await apiAuthHeaders(SEEDS.principal)
  const mappings = [
    { className: 'Grade 5', section: 'A', subject: 'Mathematics' },
    { className: 'Grade 9', section: 'A', subject: 'English' },
    { className: 'Grade 10', section: 'A', subject: 'Mathematics' },
  ].map((m, i) => ({
    id: `MAP-E2E-${i}-${m.className}`.replace(/\s+/g, ''),
    ...m,
    teacherUserId: teacher.user_id,
    teacher: teacher.name,
  }))
  const put = await fetch(`${API}/academics/teacher-allocations`, {
    method: 'PUT',
    headers,
    body: JSON.stringify([
      {
        employeeId: SEEDS.teacher.email,
        email: SEEDS.teacher.email,
        name: teacher.name,
        status: 'Active',
        teachingClasses: [...new Set(mappings.map((m) => m.className))],
        subjects: [...new Set(mappings.map((m) => m.subject))],
        mappings,
      },
    ]),
  })
  if (put.status !== 200) {
    throw new Error(`teacher allocation: ${put.status} ${await put.text()}`)
  }
  return teacher
}

export function futureRange(daysAhead = 60, span = 4) {
  const start = new Date()
  start.setDate(start.getDate() + daysAhead)
  const end = new Date(start)
  end.setDate(end.getDate() + span)
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  }
}
