# QMIS ERP — Client Delivery Report

**Status:** A–D + **Phase E complete** on AWS production (after verified backup + disposable restore). Frontend/seed hardening in **repo**; ECS image still old.
**Updated:** 2026-12-18
**Client delivery:** **not complete** — needs separately approved backend deploy + production restart proof.
**Not done without approval:** migration 0033, ECS deploy, mirror push, password resets.

Raw artifacts (gitignored under `local/`):
- Audits: `credentials/aws-demo-audit-readonly.json`, `…-after-abcd.json`, `aws-phase1-remaining-demo.json`, `aws-phase-e-after-audit.json`, `aws-phase-e-apply-result.json`
- Backup: `backups/qmis_erp_pre_phase_e_20261218_213156.dump` (+ `.sha256.txt`, `.verify.txt`)

---

## Executive summary (after Phase E)

| Item | Before E | After E |
|---|---:|---:|
| Students | 6 | **6 preserved** |
| Users | 207 | **207** |
| Calendar events | 22 | **20** (−2 CAL-DEMO) |
| Announcements | 9 | **8** (−AN-DEMO01) |
| Tasks | 23 | **21** (−2 [DEMO]) |
| Escalations | 6 | **5** (−esc_no 5) |
| Front-office records | 13 | **11** (−2 DEMO-FO) |
| HR records | 185 | **180** (−5 DEMO-HR / EMP-DIR sync) |
| Finance records | 1 | **1** (scrubbed; not deleted) |
| Role permissions | 960 | **960** |
| Audit logs | 3637 | **3637** |
| Residual confirmed DEMO markers (audit) | 14 proposed | **0 proposed** |
| Alembic AWS | 0032 | 0032 |
| `ESSL_ADMS_ENABLED` | false | false |

---

## Phase E backup (mandatory)

| Step | Result |
|---|---|
| `pg_dump -Fc` via tunnel | OK |
| File | `local/backups/qmis_erp_pre_phase_e_20261218_213156.dump` |
| Size / SHA-256 | 515 307 bytes / `f9ade05b5c852ec4970986704aa2a36fb26b6cd12dd968f7587371222e3db7f7` |
| `pg_restore -l` | OK — **399** TOC entries |
| Restore into disposable DB | `qmis_erp_phase_e_verify_20261218_213156` → tables **61**, users **207**, students **6**, calendar **22** |
| Disposable DB | Dropped after verify (not left on RDS) |

---

## Phase E cleanup results (committed)

**Pre-delete verification**
- Escalation esc_no 5: `[DEMO] Projector not working in Lab 2` / `DEMO-EVE` — confirmed synthetic.
- HR attendance `ATT-SYNC-2026-10-22-EMP-DIR-001`: `employeeId=EMP-DIR-001`, `source=ESSL Demo` — confirmed synthetic (not genuine staff punches).

**Deleted / scrubbed:** E1–E14 as approved (calendar×2, announcement+children, tasks+events×2, escalation, FO×2, hr_records×5, finance snapshot scrub).
**Preserved:** 6 students, all logins, 20 remaining calendar events, roles/permissions, audit_logs, finance snapshot row, genuine masters.

Post-audit `aws-phase-e-after-audit.json`: `proposedDeleteCount=0`.

---

## Frontend cleanup verification

- Grep: no remaining non-empty fabricated `SEED` / `DEFAULT_REQUESTS` / `INITIAL_*_SEED` business arrays in `src/` (empty `[]` only).
- **`SNAPSHOT_COA_SEED` intact** (zero-balance COA template).
- UI design/forms/navigation unchanged; modules rely on API / empty state when online.
- Browser purge `purgeObsoleteDemoStorage` (v2): demo keys only; auth/pref prefixes preserved.
- Vite production build: **OK** (~1m 29s).

---

## Seed protection + restart test (local disposable)

Repo `seed.py`: no ADM-DEMO-001 / EMP-DIR fabricate; calendar defaults only on **new campus**.
Isolated SQLite restart script: `ADM-DEMO-001=0`, `EMP-DIR-001=0`, `CAL-DEMO=0` after two seed passes — **SEED_RESTART_OK**.

**Blocker:** ECS still serves old image until separately approved deploy.

---

## Regression testing (local / disposable only)

| Suite | Result |
|---|---|
| Backend pytest | **1195 passed**, 6 skipped (~12m) |
| Seed restart (SQLite) | **PASS** |
| Frontend Vite build | **PASS** |
| Frontend `npm test` | **356 passed / 24 failed** (remaining = outdated offline mock/seed expectations after demo purge) |
| Playwright E2E (fresh disposable clone) | **55 passed / 0 failed** — parent `/select-child` empty state; HR dashboard OK |
| Linux Docker build | **N/A** — no Dockerfile / compose in this repo |
| Auth/RBAC | Covered inside pytest + Playwright staff/biometric auth tests (ADMS off confirmed in Phase 3 guards) |
| DB integrity | Phase E count guards + post-audit 0 residual confirmed demo |

No writes to live AWS during tests (E2E used local clone; seed test used memory SQLite).

---

## Migration 0033 readiness (not applied)

- Live AWS still **0032**.
- 0033 = additive nullable `users.temp_password_expires_at` — safe for logins until reissue.
- Plan: backup → upgrade on disposable → deploy seed-fix image with `ESSL_ADMS_ENABLED=false` → restart proof.
- **Do not apply / deploy without separate approval.**

---

## Remaining blockers for client delivery

1. Approve **ECS deploy** of seed-fix backend (+ optional 0033) and production **restart proof**
2. Client classify **6 students**
3. Fix/adjust 3 Playwright expectations for parent select-child / HR dashboard (test debt, not prod data)
4. Optionally align offline `npm test` mocks with empty seeds
5. Rotate/restrict known demo passwords on live ALB
6. IAM for RDS snapshots

**Do not claim client delivery complete** until production backend deploy + restart-tested.

---

## Backup (A–D era — still valid rollback point)

| Type | Result |
|---|---|
| RDS `CreateDBSnapshot` via `qmis-ops` | **Denied** |
| Logical `pg_dump -Fc` | `local/backups/qmis_erp_pre_demo_cleanup_20261218_210838.dump` (515 738 B, sha256 `720f71a7…`, TOC OK) |

Take a **new** dump before applying E.

---

## Approved A–D results (complete)

- A: ADM-0022 / ADM-0023 deleted
- B: finance snapshot scrubbed once (residual soft strings remain → E14)
- C: 3 FO demo-marker rows deleted
- D: 12 `@qmis.edu` HR seed profiles deleted; Users kept
- Preserved: 41 demo logins, 6 students, audit logs, permissions

---

## Phase archive note

Older Phase 1 dry-run content remains below for history.

---

## Phase 1 — Read-only audit

### 1.1 Database table counts (non-zero sample)

| Table | Rows | Classification note |
|---|---:|---|
| `audit_logs` | 3632 | System / history — **preserve** |
| `role_permissions` | 960 | System config — **preserve** |
| `notifications` | 330 | Mixed; review later |
| `users` | 207 | Includes 41 `@qmis.edu` + staff — **preserve logins** |
| `hr_records` | 185 | JSON bags (attendance, payroll-ish) — review |
| `hr_employees` | 163 | Mostly school staff + ~12 demo-linked profiles |
| `ops_records` | 105 | Ops JSON collections |
| `students` | **6** | **Unverified — preserve until client confirms** |
| `admission_enquiries` | 18 | Soft demo flags empty after purge |
| `admissions` | 18 | **2 ZZ\* admissions still flagged** (see below) |
| `calendar_events` | 22 | May include seed holidays — unverified |
| `finance_records` | 1 snapshot | **Demo string hits in body** |
| `front_office_records` | 16 | **3 bodies match demo markers** |
| `alembic_version` | 0032 | System |

Full 61-table map is in the audit JSON.

### 1.2 Students (must preserve until client confirms)

| Admission # | Name | Class |
|---|---|---|
| ADM-0001 | Aarav | (as stored) |
| ADM-0005 | Karan | |
| ADM-0033 | karan lokesh | |
| ADM-0034 | Inward | |
| ADM-0035 | sanjay | |
| ADM-0038 | Revan R | |

**Action:** Do **not** delete. Client must mark each as genuine or disposable.

### 1.3 Login accounts

| Group | Count | Action |
|---|---:|---|
| `@qmis.edu` demo logins | 41 | **Keep** (explicit request) |
| Other users (staff/parents/etc.) | ~166 | **Keep** |
| Known shared demo passwords (`admin123`, `teacher123`, …) | — | **Security risk** for client live — need approved rotation plan |

### 1.4 Confirmed demo/test already removed (earlier same day)

| Entity | Removed |
|---|---:|
| Students (DEMO-*, Smoke/Flow/Browser/ZZ/Verify/Persist, Demo Child, …) | 25 |
| Linked guardians / attendance / marks / TC (partial) | yes |
| Demo-ish admissions | 19 |
| Demo-ish enquiries | 12 |

### 1.5 Soft-flagged residual candidates (NOT deleted — need approval)

| Entity | Evidence | Proposed |
|---|---|---|
| Admissions `ADM-0022` ZZ Clean, `ADM-0023` ZZ Race | first_name `ZZ` | Delete after approval |
| Finance `snapshot` id `66a13718-…` | body matches DEMO-/Smoke/Flow markers | JSON scrub (not table truncate) |
| Front office: `student-gate-passes`, `student-re-enrollments`, `student-transfers` (3 rows) | body demo markers | Review + delete or rewrite |
| HR profiles EMP-DIR-001 / EMP-COO-001 / EMP-PRI-001 / EMP-TCH-001 + other `@qmis.edu` HR | seed-linked UX profiles | Optional remove (keep User rows) |
| `calendar_events` (22) | may include `ensure_defaults` holidays | Client/school confirm |
| Ops / HR / audit JSON bags | volume present; not pattern-bulk-deleted | Module-by-module review next |

### 1.6 System configuration — preserve

Campuses, roles, permissions, role_permissions, academic/financial years, Alembic version, JWT users (except optional password rotation).

---

## Phase 1 — Frontend demo-data surface audit

| Area | Finding |
|---|---|
| `src/Common/demoDomain/*` | Still present; several **non-empty** seeds (`securitySeeds`, `auditSeeds`, `governance`) |
| `ensureSeed` + `campusJsonStore` | When campus API is on, `ensureCampusSeed` returns `[]` and hydrates API — **good** |
| When API off / unmapped keys | Browser can still seed localStorage sample rows |
| Empty seed arrays | Many ops modules already `SEED = []` |
| Finance snapshot COA seed | `SNAPSHOT_COA_SEED` exists in frontend accounting helpers — verify live path uses API |
| Empty states | Not uniformly “No students registered” style across all modules |

**Phase 3 work (after approval):** replace remaining non-empty seeds with empty defaults; harden empty states; versioned localStorage wipe for obsolete `schoolerp-*-v1` demo keys only.

---

## Phase 1 — Seed / restart prevention

| Item | Status |
|---|---|
| Local `seed.py` no longer creates `ADM-DEMO-001` | **Done in workspace** |
| ECS running image includes that fix | **No** — deploy required |
| `ENVIRONMENT=development` on ECS | Still enables `seed_demo_accounts` (login repair + HR demo links) |
| Production-safe path | Needs strong Secrets Manager JWT/DB + `ENVIRONMENT=production` later |

---

## Phase 2 — Dry-run proposal (awaiting approval)

### Before any further delete

1. Fresh RDS snapshot / verified backup
2. Approve exact ID list below
3. Transactional delete only approved IDs
4. Re-run read-only audit

### Proposed deletion list (IDs)

**A. Admissions (confirmed ZZ test names)**

- `09d84258-d8cc-415c-a6f3-9deb727a71ff` — ADM-0023 ZZ Race
- `e31da668-7734-4f79-966d-8a61ee5fef39` — ADM-0022 ZZ Clean

**B. Finance snapshot scrub**

- `66a13718-81dc-42fe-9aad-664784fbf19f` — collection `snapshot` — scrub demo references; do **not** drop genuine fee history without review

**C. Front office rows with demo body markers**

- `66a1fa4c-ff19-495b-ac78-278fd89d1c26` — student-gate-passes
- `6a466cb9-c557-46cc-b826-1cef0d61b6b3` — student-re-enrollments
- `b0181c93-fd5b-4c12-a1fd-afc438d1dcfa` — student-transfers

**D. Optional — HR demo seed profiles only (keep Users)**

- Profiles whose email ends with `@qmis.edu` and/or codes `EMP-DIR-001`, `EMP-COO-001`, `EMP-PRI-001`, `EMP-TCH-001`

**E. Blocked until client reply**

- All 6 remaining students

### Explicitly out of scope for next delete pass

- Truncating tables
- Full DB replace
- Removing `@qmis.edu` login Users
- Removing genuine staff Users / HR employees with school emails
- Enabling `ESSL_ADMS_ENABLED`
- Deploying backend without 0033 decision

---

## Phases 3–8 — Status (not started beyond notes)

| Phase | Status |
|---|---|
| 3 Frontend demo removal + empty states | Planned after Phase 2 approval |
| 4 Prevent re-seed (deploy seed fix + env) | Code ready locally; deploy blocked |
| 5 Demo login verification | Logins work; parent portal has no demo child (by design after purge) |
| 6 Deployment readiness | AWS on **0032**; repo has **0033**; need backup + approval before push |
| 7 Full pytest / Playwright / Docker | Deferred to post-approval session |
| 8 This report | Living document — Phase 1 filled |

---

## Security note (demo logins)

Privileged accounts such as `admin@qmis.edu` / `superadmin@qmis.edu` still use **well-known seed passwords** on the live ALB. For client delivery this needs an approved arrangement (disable, rotate, or IP-restrict). Not changed in Phase 1.

---

## Approval checklist (reply to continue)

Please approve or reject each item:

- [ ] **A** Delete ZZ admissions ADM-0022 / ADM-0023
- [ ] **B** Scrub finance snapshot demo strings (or replace snapshot after export)
- [ ] **C** Delete 3 front-office demo-marker rows
- [ ] **D** Optional: remove `@qmis.edu` HR seed profiles (keep Users)
- [ ] **E** Client classification of 6 students (list genuine vs delete)
- [ ] Create/verify **RDS backup** before any of A–D
- [ ] Deploy seed-fix image only after **0033** decision + backup

---

## Final objective progress

Clean ERP with login accounts + genuine client data only: **partially achieved**. Confirmed fabricated students/enquiries largely cleared; residual JSON/admission/frontend/demo-password risks remain pending your approval.
