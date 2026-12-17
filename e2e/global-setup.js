/* global process */
// Mandatory database identity check before ANY Playwright test runs.
// Aborts the whole run if the backend target is the original staging DB, the sanitized production
// candidate, or an AWS database. Create a clone with `python -m scripts.make_e2e_clone` (in backend/), start the
// backend with QMIS_ENV_FILE=.env.e2e-clone QMIS_REQUIRE_TEST_DB=1, and export the same two variables here.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export default async function globalSetup() {
  const here = path.dirname(fileURLToPath(import.meta.url))
  if (process.env.QMIS_REQUIRE_TEST_DB !== '1') {
    throw new Error(
      'ABORT: QMIS_REQUIRE_TEST_DB=1 is not set. Create a disposable clone (backend: python -m scripts.make_e2e_clone), ' +
        'start the backend against it and export QMIS_ENV_FILE + QMIS_REQUIRE_TEST_DB=1 so the identity check is enforced.',
    )
  }
  const res = spawnSync('python', ['-m', 'app.core.db_identity'], {
    cwd: path.join(here, '..', 'backend'),
    env: process.env,
    encoding: 'utf-8',
  })
  const out = `${res.stdout || ''}${res.stderr || ''}`.trim()
  if (res.status !== 0) throw new Error(`ABORT: unsafe E2E database target.\n${out}`)
  console.log(`[e2e] ${out}`)
}
