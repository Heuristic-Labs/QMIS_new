# Testing report

## Latest run (17 December 2026, release approval round, secure Candidate V2)

| Check | Result |
|---|---|
| Pytest | `python -m pytest tests/ -q` -> **1194 passed, 0 failed, 6 skipped** (~51 min, SQLite in memory). Baseline was 1183 / 0 / 5 |
| New tests | `tests/test_temp_credential_expiry.py` (10: generator, expiry on create, expired credential refused, session killed at expiry, reissue invalidates old credential, single use, legacy rows, lockout, batch eligibility); `tests/test_migration_temp_credential_expiry.py` (SQLite always; PostgreSQL opt-in) |
| PostgreSQL migration tests | `TEST_PG_URL` against a scratch database -> **42 passed** (also fixed a latent `text()` bug in the substitute-duties migration test) |
| Candidate V2 security script | `scripts/validate_candidate_security.py --v2` on a disposable clone -> **86 passed, 0 failed** (120 staff, expiry, forced change, lockout, reissue invalidation, admins untouched, V1 unchanged) |
| Playwright (disposable clone of V2) | **55 passed** (50 existing + 5 production-candidate specs) |
| Frontend build | `npm run build` -> pass |
| ESLint | Pre-existing backlog (~550 errors); reviewed, no runtime or security-class issues; none in release files |
| Notes | Skips are environment-only (PostgreSQL opt-in, file-SQLite engine, roster workbook not in Git). Not covered: real central-admin passwords (pending the user), AWS (blocked), real students/parents (none exist). All databases used were disposable clones and have been dropped. |
