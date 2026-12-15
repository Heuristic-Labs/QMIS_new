# QMIS ERP — End-to-End Workflow Report

**Date:** 15 December 2026  
**Phase:** 2 workflows + Phase 3 stability  
**Branch:** `phase3-stability-readiness`  
**Stack:** FastAPI `:8000` + Vite `:5173` + SQLite `backend/qmis_erp_e2e.db`  
**ADMS:** `ESSL_ADMS_ENABLED=false` (local `.env` corrected; no physical biometric devices)

---

## Verdict

Phase 2 expanded live browser↔API↔DB Playwright coverage. Phase 3 cleared unexplained pytest failures and re-verified E2E.  
**Playwright: 50 passed** (47 Phase-2 + 3 Phase-3 regression). **Pytest: 1123 passed, 0 failed, 39 skipped.**  
This is **not** complete ERP / production verification — see Phase 3 report and remaining gaps. Do not treat the product as fully deploy-certified.

---

## Totals

| Suite | Passed | Failed | Skipped | Errors | Notes |
|---|---:|---:|---:|---:|---|
| Playwright (`npx playwright test`) | **50** | 0 | 0 | 0 | Phase 2 + Phase 3 regression guards |
| Backend pytest (`python -m pytest tests/ -q`) | **1123** | **0** | 39 | **0** | Phase 3 cleared prior 62 fails / 6 errors |
| Frontend production build (`npm run build`) | pass | — | — | — | Built successfully |
| Frontend lint (`src/**`) | — | **514 errors / 35 warnings** | — | — | Controlled backlog; see `QMIS_ERP_PHASE3_STABILITY_REPORT.md` |

### Playwright breakdown

| Spec | Tests | Status |
|---|---:|---|
| `e2e/01-role-logins.spec.js` | 20 | pass |
| `e2e/02-ops-pro-fileroom-cctv.spec.js` | 3 | pass |
| `e2e/03-hr-leave-finance-refund.spec.js` | 3 | pass |
| `e2e/04-biometric-synthetic.spec.js` | 2 | pass |
| `e2e/05-academic-workflows.spec.js` | 5 | pass |
| `e2e/06-finance-workflows.spec.js` | 3 | pass |
| `e2e/07-front-office-ops.spec.js` | 7 | pass |
| `e2e/08-student-parent-portals.spec.js` | 4 | pass |
| `e2e/09-phase3-regression.spec.js` | 3 | pass (ADMS / refund / smoke) |

**Net suite size:** 50. Phase 3 details: `QMIS_ERP_PHASE3_STABILITY_REPORT.md`.

---

## Newly verified workflows (Phase 2)

### Academic

1. **Timetable** — create unique class/section → allocate teacher → PUT `class-timetables` → browser principal list → edit term → re-GET → UI reopen.  
2. **Lesson plan** — teacher POST → submit → GET reopen → teacher lesson-plan UI.  
3. **Enterprise exam** — principal POST `/exams` → GET by id → list → examination timetable UI.  
4. **Marks entry** — enroll synthetic student → approve exam (principal→director) → teacher POST `marks-batches` → GET entries → mark-entry UI.  
5. **Syllabus + sample questions** — teacher PUT academics collections (after allocation) → GET → syllabus / sample-questions UI.

### Finance

1. **Fee collection (test mode)** — desk `collect-payment` CASH (no live merchant charge) → installment paidAmount + cash book → account-head dashboard. Gateway intent demo/razorpay OPEN confirmed; `gateway-confirm` without capture correctly blocked.  
2. **Refund request → approve/reject** — PUT `/finance/refunds` → status Approved/Rejected → teacher write denied (403).  
3. **HR concession** — POST `/hr/concessions` → `apply-hr-concessions` → revoke → renew → teacher apply denied.

### Front Office / ops

1. **Student gate pass** — create → principal `/decision` Approved → persist.  
2. **Material gate pass** — create → confirm `/decision` is **404 by design** → FO PUT update → persist.  
3. **GRP** — stationery create → update billNo → persist.  
4. **Visitor** — ops `gate-visitors` check-in → check-out → list.  
5. **Admissions** — create → PATCH → GET.  
6. **Maintenance** — PUT `maint-requests` → browser requests page → re-GET.  
7. **Canteen menu** — admin PUT `canteen-menu` → re-GET.

### Student / Parent

1. Student login/dashboard + timetable route; blocked from `/admin`.  
2. Parent login/dashboard; `/finance/my-fees` readable or empty; blocked from `/teacher`.  
3. Parent hostel-gate-pass isolation (foreign pass hidden; full FO list 403).  
4. Student/parent cannot PUT finance refunds.

---

## Remaining untested / incomplete workflows

- Full **UI form** create for timetable/lesson/marks (tests use API write + browser verify; not every field clicked in the form).  
- Marks **approval chain** publish to parent/student results UI.  
- Live **Razorpay capture** settlement (intentionally not exercised; desk CASH used).  
- Hostel gate pass parent→principal full UI.  
- Canteen **orders** / inventory deep paths; canteen-manager role login not in Phase 2 matrix.  
- Library, transport enrollment, hostel assignment, IT tickets, stationery procurement full loops.  
- Biometric **physical** punch / ADMS (must stay off).  
- Joint Director Audit question-bank UI (academics sample-questions covered instead).

---

## Real bugs / product facts discovered

| Finding | Severity | Status |
|---|---|---|
| Timetable PUT rejects unknown teacher names until Teacher Allocation includes them | Expected validation | Documented; E2E seeds allocation |
| Timetable TT-04 / teacher slot conflicts accumulate on shared E2E DB if synthetic rows kept | Test harness risk | Mitigated by dropping prior `E2E TT *` rows |
| Material gate passes have **no** `/decision` endpoint (404) | Product fact | Tests assert 404; FO PUT used for lifecycle |
| `gateway-confirm` with demo Razorpay returns `payment_pending` without capture | Expected | Fee E2E uses desk CASH instead of fake capture |
| Empty masters (classes/subjects) block academic writes | Environment | Seeded Grade 5/9/10 + MAT/ENG on e2e DB |

**Bugs fixed in product code this phase:** none required for green harness (harness + seed only).  
**Bugs fixed and retested:** N/A (no product patch).

---

## Cross-role permission results

| Check | Result |
|---|---|
| Teacher cannot PUT `/finance/refunds` | 401/403 |
| Teacher cannot `apply-hr-concessions` | 401/403 |
| Parent cannot list full FO hostel-gate-passes | 403 |
| Parent list excludes foreign hostel pass | pass |
| Student/parent blocked from staff dashboards via router | pass |
| Principal decides student gate pass; material decision N/A | pass / 404 |

---

## Full pytest investigation (62 failed + 6 errors)

Re-run: `cd backend && python -m pytest tests/ -q --tb=no`  
**1057 passed, 62 failed, 38 skipped, 6 errors** in ~9m.

Dominant classes (unchanged from Phase 1 audit):

1. **Frontend static contract tests** (`test_frontend_fixes_static`, PRO/FileRoom/CCTV static, announcements/auth static) — source string/layout assertions drift.  
2. **Staff roster provision** (`test_staff_login_provision`, `test_staff_reconciliation`) — Excel/roster count mismatches.  
3. **Attendance sync** — background loop / role gate expectations.  
4. **Errors** in HK/IT/canteen “add request” static parsers (6 errors).

Assertions were **not** weakened. These remain open CI debt; not hidden.

---

## Evidence / commands

```text
# Stack (already running)
# uvicorn app.main:app --host 127.0.0.1 --port 8000  (cwd backend, qmis_erp_e2e.db)
# npm run dev -- --host 127.0.0.1 --port 5173

npx playwright test
# → 47 passed (1.9m)

cd backend
set ESSL_ADMS_ENABLED=false
python -m pytest tests/ -q --tb=no
# → 1057 passed, 62 failed, 38 skipped, 6 errors

npm run build
# → pass

npm run lint
# → 555 errors, 35 warnings (pre-existing)
```

Artifacts: `e2e/results/results.json`, Playwright traces under `test-results/` on failure only.

New source: `e2e/05-academic-workflows.spec.js`, `e2e/06-finance-workflows.spec.js`, `e2e/07-front-office-ops.spec.js`, `e2e/08-student-parent-portals.spec.js`, `e2e/helpers/seed.js`.

---

## Honesty statement

Complete ERP verification is **not** claimed. Phase 2 verified the listed workflows with synthetic data on the isolated E2E DB. Commit/push/deploy were not performed.
