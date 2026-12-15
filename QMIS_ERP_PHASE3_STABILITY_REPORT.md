# QMIS ERP — Phase 3 Stability & Production Readiness Report

**Branch:** `phase3-stability-readiness`  
**Date:** 15 December 2026  
**ADMS:** `ESSL_ADMS_ENABLED=false` (enforced in local `.env` + E2E guards)  
**Commit/push/deploy:** not performed (awaiting approval)

---

## Verdict

Backend pytest moved from **62 failed + 6 errors** to **0 failed + 0 errors** (1123 passed, 39 skipped).  
Playwright E2E is **50/50 passed** (47 Phase-2 workflows + 3 Phase-3 regression guards).  
Frontend production build passes. ESLint remains a **controlled backlog** (primarily unused vars + `set-state-in-effect`), with critical `no-undef` / `no-dupe-keys` cleared in `src/`.

**Not claiming full production readiness** while ESLint debt, missing staff Excel workbook, and operational runbooks remain incomplete.

---

## Initial vs final results

| Check | Initial (baseline) | Final (Phase 3) |
|---|---|---|
| Pytest | 1057 passed, **62 failed**, 38 skipped, **6 errors** | **1123 passed, 0 failed**, 39 skipped, **0 errors** |
| Playwright | 47/47 | **50/50** (+3 regression guards) |
| Frontend build | pass | pass |
| ESLint (repo `npm run lint`) | 555 errors / 35 warnings | ~559 errors / ~36 warnings (tests/e2e noise) |
| ESLint (`src/**` only) | ~525 / 36 | **514 errors / 35 warnings** (critical undef/dupe = **0**) |

Skipped (39): includes staff Excel reconciliation when redacted workbook is absent (`local/staff/queen-mira-staff-roster.xlsx` / `QMIS_STAFF_XLSX`) — **documented fixture gap**, not a silent weaken.

---

## Failure classification (initial 62 + 6)

| Category | Count (approx.) | Disposition |
|---|---:|---|
| Legacy frontend-static (PRO/CCTV/File Room/auth/announcements/fixes) | ~51 | Updated tests to current architecture; fixed real IT AddRequest fake-success |
| Roster / missing import module | 3 | EMP-QMIS snapshot fixture; `_import_staff_to_hr_seed` restored; Excel test skips if workbook missing |
| Attendance env pollution (`.env` had auto-sync + ADMS true) | 2 | `.env` set false; tests force safe defaults |
| File upload / central admin / maintenance static | ~5 | Expectations aligned with current wiring |
| jiti `import.meta` errors (6) | 6 | `readEnv()` without bare `import.meta` token; opsApi uses `readEnv` |

---

## Bugs fixed (application)

1. **IT AddRequest** showed success without persisting — rewired to `OperationsRequestWorkspace` + `addRequest` / `persistCampusJson`.
2. **`opsApi` / `apiClient.readEnv`** broke Node/jiti loaders — safe env reader; exported `readEnv`.
3. **Local `.env`** had `ESSL_ADMS_ENABLED=true` and `ATTENDANCE_AUTO_SYNC_ENABLED=true` contrary to policy — set both **false**.
4. **Duplicate TitleMappings** keys for coordinator student-placement.
5. **`escapeHtml` undefined** in Star-of-Year print path (XSS-hardening).
6. **financeOpsSync** constant-truthy `||` id expression.
7. **buildingMaintenance** duplicate object key `cost`.
8. **EnterpriseRecognitionPage** mutated `useState` object — immutable update.

---

## Files modified (high level)

- App: `AddRequest.jsx` (IT), `apiClient.js`, `opsApi.js`, `EnterpriseRecognitionPage.jsx`, `TitleMappings.jsx`, `financeOpsSync.js`, `buildingMaintenanceData.js`, `backend/.env`
- Tests: portal static suites (PRO/CCTV/File Room), `test_frontend_fixes_static.py`, attendance/staff/reconciliation tests, fixtures `hrSeed_emp_qmis_snapshot.js`
- Docs helper: `docs/_import_staff_to_hr_seed.py`
- E2E: `e2e/01-role-logins.spec.js` (goto vs reload), `e2e/09-phase3-regression.spec.js`
- Scripts: `reconcile_staff_roster.py` prefers EMP-QMIS snapshot

---

## ESLint backlog (controlled)

| Rule | Approx. `src/` count | Priority |
|---|---:|---|
| `no-unused-vars` | 246 | Cleanup backlog (non-runtime) |
| `react-hooks/set-state-in-effect` | 204 | React Compiler / pattern migration |
| `react-refresh/only-export-components` | 45 | DX only |
| Other hooks purity/memo | ~13 | Incremental |
| `react-hooks/error-boundaries` | 1 | FO Dashboard try/catch JSX — remaining |

**Not disabled globally.** Critical runtime rules (`no-undef`, `no-dupe-keys`) cleared for `src/`.

---

## Playwright regression

- Full suite: **50 passed** (roles, PRO/FileRoom/CCTV, academics, finance, FO, portals, Phase-3 guards).
- Guards: ADMS disabled; teacher refund forbid; admin dashboard after IT persist change.
- Attention areas re-verified: timetable slots, exams/marks, refunds, concessions, gate passes, admissions, student/parent isolation, PRO/FileRoom/CCTV.

---

## Production readiness review

| Area | Status | Notes |
|---|---|---|
| Environment | Partial | `.env.example` documents safe defaults; local `.env` now ADMS/auto-sync **false**. Secrets still live in `.env` (must not commit). |
| Migrations | Present | Alembic through `0032_essl_device_requests.py`. Deploy must run `alembic upgrade head` on Postgres. |
| AuthZ | OK for covered APIs | E2E + pytest cover refunds/gate/parent isolation; continue RBAC audits for new collections. |
| API errors | OK | Structured `fail()` codes used widely. |
| CORS | OK for local | `cors_origins` default localhost:5173; production must set explicit allow-list. |
| Secrets | Risk | Default JWT placeholder exists for local; production must use ≥32-char secret via env. Never commit real tokens. |
| Logging / audit | Present | Audit middleware + `audit_logs`; ensure PII retention policy. |
| DB backups | Scripted | `backend/scripts/backup_live_db.py` for Postgres; schedule + restore drill still required. |
| Deploy / rollback | Incomplete | ECS/ops scripts exist in tree; no Phase-3 verified deploy. Rollback via previous task def + DB restore not rehearsed here. |
| Biometric | Off | ADMS false; no device reconfiguration. |

### Deployment blockers (honest)

1. ESLint error backlog (514 in `src/`) — not a hard runtime blocker but gates CI quality.
2. Staff Excel workbook not in repo — provision/reconcile Excel path incomplete without redacted file.
3. No approved production secret rotation / CORS production values verified in this phase.
4. No deploy rehearsal or rollback drill executed.

---

## Remaining failures

- **Pytest:** none unexplained (0 failed).  
- **Skipped:** staff Excel reconciliation until workbook provided.  
- **ESLint:** controlled backlog above.  
- **Product gaps outside Phase 3:** deep UI form E2E for every module, live Razorpay capture, physical biometric — unchanged from Phase 2 honesty statement.

---

## Commands (evidence)

```text
git checkout -b phase3-stability-readiness

cd backend
set ESSL_ADMS_ENABLED=false
set ATTENDANCE_AUTO_SYNC_ENABLED=false
python -m pytest tests/ -q --tb=no
# → 1123 passed, 39 skipped, 0 failed

npx playwright test
# → 50 passed

npm run build
# → pass

npx eslint "src/**/*.{js,jsx}"   # src: 514 errors / 35 warnings (critical undef/dupe cleared)
```

---

## Assessment

| Question | Answer |
|---|---|
| Zero unexplained backend test failures? | **Yes** |
| Controlled ESLint backlog? | **Yes** (classified; criticals cleared) |
| Existing E2E workflows still pass? | **Yes** (50/50) |
| Production ready to deploy? | **No** — complete ops checklist, secrets, CORS prod, backup drill, and CI lint gate first |
