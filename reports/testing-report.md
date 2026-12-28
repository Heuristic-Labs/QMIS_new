# Testing report

## Latest run (28 December 2026 — pre-primary classes on admission)

| Check | Result |
|---|---|
| Class order unit tests | **3 passed**, 0 failed |
| Class name and admission pytest | **21 passed**, 0 failed |
| Browser check, front office new admission | Playhome (Pre), PKG (Pre-KG), KG 1 (LKG) and KG 2 (UKG) appeared before Grade 1. Each selection kept the school's class name |
| Browser check, front office enquiry and admin new admission | Same class order and labels. PKG and KG 2 could be selected |
| Coverage notes | Checked on a disposable local database. The live site still has the previous list until this change is deployed. |

## Earlier run (28 December 2026 — portal logins after enrolment)

| Check | Result |
|---|---|
| Portal login, admission, fee rule and frontend guard pytest | **110 passed**, 0 failed |
| Portal login Playwright tests | **3 passed**, 0 failed. Covered adding parent and student logins, signing in with them, linking a sibling to an existing parent, junior grades, and the unchanged form for admissions that are not enrolled |
| Lint on changed frontend files | Passed |
| Coverage notes | Browser tests ran on a disposable local database. The full backend suite was not rerun. |

## Earlier run (28 December 2026 — required admission fees)

| Check | Result |
|---|---|
| Admission, fee gate, receipt, privacy and frontend guard pytest | **151 passed**, 0 failed |
| Admission stage unit tests | **5 passed** |
| Academic and front office Playwright tests | **12 passed** |
| Browser check, new admission | Blank fee, 0 fee and missing fee group were rejected. Valid fees saved |
| Browser check, edit admission | Clearing the registration fee was rejected |
| Finance unit tests | **43 passed**, 3 failed. The new year filter test passed. The failures cover payroll, HR leave and stationery screens, which were not changed |
| Browser check, fee structure year filter | Listed the saved 2026-2027 year. Selecting it filtered the rows and Reset returned to All years |
| Coverage notes | The full backend suite was not rerun. |

## Earlier run (28 December 2026 — admission transport selection)

| Check | Result |
|---|---|
| Admission checks in `tests/test_frontend_fixes_static.py` | **4 passed**, 0 failed |
| Lint on `AddAdmission.jsx` | Passed |
| Browser check, front office new admission | All five transport modes stayed selected. Leaving School Bus cleared route and stop. The draft kept the chosen mode |
| Browser check, student and parent state | Changing state after choosing a city kept the new state and cleared the city |
| Browser check, edit admission | Transport mode stayed selected and the loaded student details were kept |
| Coverage notes | The admin admission page uses the same component and was not opened separately. The full backend suite was not rerun. |

## Earlier run (24 December 2026 — final LMS, transport, canteen and Home Fun gaps)

| Check | Result |
|---|---|
| Focused gap, student leave, Home Fun and remaining ops pytest | **15 passed** |
| Remaining workflow pytest | **3 passed** |
| Academic access and collections pytest | **35 passed** |
| Full backend pytest | **1229 passed**, 6 skipped, 1 warning (12 min 5 s) |
| Frontend production build | Passed |
| Backend ECS deploy | Workflow `51629918962` success |
| Frontend ECS deploy | Workflow `51629912284` success |
| Live `/health` | HTTP 200, `{"status":"ok"}` |
| Live Director LMS | Student and teacher Home Fun lists loaded with 0 live assignments |
| Live transport expenses | Fuel tab showed 1 campus row. Service and other tabs showed empty tables |
| Live canteen reports | 1 live order. CSV and Excel enabled. Order Summary still unavailable |
| Live Home Fun access | Unauthenticated 401. Pending-placement student has no portal login, so the new empty state was not opened live |
| ADMS | `admsEnabled` false |
| Notes | Genuine school records were not modified. Hostel fees, MFP, exam weightage, payment, GPS, email, WhatsApp and biometric settings were not changed. |

## Earlier run (24 December 2026 — production deploy of remaining modules)

| Check | Result |
|---|---|
| Targeted backend pytest | **72 passed** (`test_student_leave_and_home_fun`, `test_remaining_pending_ops`, `test_admin_users`, `test_hr_modules`, `test_exams`) |
| Full backend pytest | **1221 passed**, 6 skipped (reused; application code unchanged after that run) |
| Frontend unit tests | **382** tests, **358 passed**, **24 failed**. Rechecked: pre-existing demo/assertion failures, not production defects from this release |
| Frontend production build | Passed |
| PostgreSQL migration tests | **56 passed** (reused). No new Alembic revision |
| Backend ECS deploy | Workflow `51618754541` success |
| Frontend ECS deploy | Workflow `51618762008` success |
| Live `/health` | HTTP 200, `{"status":"ok"}` |
| Live sign-in and admin pages | Admin login succeeded. Dashboard, student leave, roles, admissions and staff leave loaded |
| Live module APIs | Unauthenticated 401. Authorized admin GET 200 for the updated collections |
| ADMS | `admsEnabled` false |
| Notes | Genuine school records were not modified. Payment, GPS, email, WhatsApp and biometric settings were not changed. |

## Earlier run (24 December 2026 — remaining pending and partial functionalities)

| Check | Result |
|---|---|
| Full backend pytest | **1221 passed**, 6 skipped, 1 warning (9 min 24 s) |
| Frontend unit tests | **382** tests, **358 passed**, **24 failed** |
| Playwright e2e | **61 passed**, 0 failed (clone database, API 8010, app 5174) |
| PostgreSQL migration tests | **56 passed** |
| Frontend production build | Passed |
