# Testing report

## Latest run (9 December 2026, Front Office + Finance demo-purge)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_front_office_parents_api_static.py tests/test_enroll_fee_gate.py -q -p no:cacheprovider` from `backend` |
| Result | **18 passed, 0 failed** |
| Coverage of this session | FO Parent Database API wiring + sidebar/route static checks; enroll fee gate unchanged/green |
| Not rerun | Full backend suite; Account Head UI browser pass |

## Prior run (9 December 2026, academic demo-purge)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_academics_collections.py tests/test_timetable_allocation_extended.py tests/test_exams.py tests/test_exams_reportcards_analytics.py tests/test_attendance.py tests/test_lesson_plans.py tests/test_migration_substitute_duties.py -q -p no:cacheprovider` from `backend` |
| Result | **74 passed, 1 skipped, 0 failed** |
| Coverage of this session | Academic FE demo/seed purge (fail-closed empty); backend academic API suite unchanged and green |
| Not rerun | Full backend suite; frontend `npm test` / `vite build` |

## Prior run (9 December 2026, academic modules gap-fix focus)

| Check | Result |
|---|---|
| Command | Same academic suite as above |
| Result | **74 passed, 1 skipped, 0 failed** |
| Coverage of this session | Online-class FE save/list hydrate, timetable edit route, substitute-duty mount, marks `entryCount` mapper, student results API page, portal online/extra lists, allocation Admin view-only notice, timetable/allocation create audits |
| Not rerun | Full backend suite; frontend `npm test` / `vite build` |

## Latest run (3 December 2026, end of night, full suite and classification, band, fee, dashboard, timetable and allocation checks)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/ -q -p no:cacheprovider --tb=line -rfE` from `backend` (full suite, run after all of today's code changes) |
| Result | **1002 passed, 65 failed, 6 errors, 38 skipped** (1052 s). Earlier today: 1000 passed, 65 failed, 6 errors. The same 65 failures and 6 errors as before; the 2 extra passes are the new tests from this session. No test was edited to make a failure pass |
| Failure classification (65 failed) | **No failure is in a backend API test** (admissions, attendance, placement, fee gate, timetable and allocation API tests, leave, exams, finance all pass). See the table below |
| Scratch checks (port 8001 / 5176, `qmis_erp_uat`, clean DB and port 8000 untouched) | Band screen set and persisted after reload (6-10 and 1-5, audit `COORDINATOR_GRADE_BAND_SET`). Coordinator band limits: 6-10 coordinator places Grade 9 (200), 1-5 and unassigned coordinators get 403. Convert Enquiry fee 5000 then enrol 409 `fee_pending`, Finance waiver 200, enrol 200, place roll 1 section A. Front Office dashboard in the browser matched the database (3 enquiries, 1 follow-up, 0 pending, 8 enrolled, 0 gate passes), no sample names, date filter changed the range count to 0 and kept "3 in total". Allocation: coordinator and teacher 403, Principal sets class teacher (database section and screen agree), duplicate mapping 409 with count unchanged (10). Timetable: coordinator in band saves as Pending, outside band 403, Principal approve and deny, student sees it only when Approved, student write 403, nine validation and conflict cases all 422 as expected, back-to-back allowed. Principal class timetable list after reload shows `CTT-UAT-1`, `CTT-UAT-C9`, `CTT-UAT-G9`, and the Class and Section filters now list Grade 3, Grade 9 and A, B |
| Changed or added tests this session | `test_attendance_class_list_is_in_school_order`, `test_attendance_cannot_be_marked_for_a_future_date`, placement idempotence and admission roll number and section assertions in `test_exam_schedule_and_marks_association.py`, `test_converted_enquiry_gets_the_configured_registration_fee_and_cannot_enrol_free` in `test_enroll_fee_gate.py`, and the static attendance check in `test_attendance_sync.py` now points at `LiveClassAttendance.jsx` |
| Not covered by a test | The rewritten Front Office dashboard and the timetable filter fix have no automated test; they were checked in the browser only. `npm test`, `eslint` on the two edited screens: eslint clean on `Dashboard.jsx` and `ClassTimetableList.jsx`; `npm test` and `vite build` not rerun |
| Not done | Per-page review of 11 "inert search" failures; the timetable and allocation create, approve and deny audit gap (no audit entry written) is a finding, not changed |

### Classification of the 65 failures and 6 errors

| Group | Count | Cause | Class |
|---|---|---|---|
| `test_frontend_fixes_static.py` | 34 failed | Source-text assertions on page files. 11 are `test_inert_search_pages_wire_filter_list_rows` (expects `filterListRows`; `BookList.jsx` filters with its own code, so that one is a stale test, but `Gatekeeper/GatePass/GatePassList.jsx` shows a search box with no state behind it). The rest expect strings such as `await addRequest(form`, `MAX_BATCH`, `createLessonPlanApi`, `<StudentDatabaseListView`, `isRouteBilledFee(row)` that the current code spells differently | Mostly stale static tests. **11 need a page-by-page review: at least one is a real inert search.** Not changed |
| `test_frontend_fixes_static.py` | 6 errors | Fixture setup fails: `SyntaxError: Cannot use 'import.meta' outside a module` while jiti loads `src/services/apiClient.js` (file unchanged since the last commit; Node v24.17.0, jiti 2.7.0) | Environment or tooling. Not a code regression |
| `test_pro_frontend_static.py` | 7 | Assert `"PRO: 'pro'"`, `import("./Layout/ProLayout")`, sidebar title strings and similar. `roles.js` now defines roles with `Object.defineProperty` (`PRO: { value: 'pro', ... }`) and sidebars live in `sidebarLinks.js` | Stale static tests (code was refactored). The portals still exist |
| `test_file_room_frontend_static.py` | 4 | Same pattern for File Room (`FILE_ROOM: 'fileroom'` is now `FILE_ROOM: { value: 'fileroom', ... }`) | Stale static tests |
| `test_cctv_room_frontend_static.py` | 4 | Same pattern for CCTV | Stale static tests |
| `test_front_office_parents_api_static.py` | 5 | Parent Database menu title, route and API helper names (`listStaffParentsApi`, `getStudentApi`, `mapStaffParentApiRowToListRow`) | Stale static tests. The parent list page was not browser-checked, so whether the page still works is unverified |
| `test_ops_role_login_portals_suite.py` | 2 | One checks role constants, one is the CCTV login case whose API part passes (it fails on the line that looks for `/cctv-room/dashboard` in `AuthContext.jsx`) | Stale static tests |
| `test_central_admin_accounts.py`, `test_maintenance_housekeeping_isolation.py`, `test_frontend_production_readiness_static.py`, `test_file_fields_uploads.py` (2) | 5 | Source strings: admin home path, a maintenance route, `await saveOrders(`, `FileUploadField` and `type='file'` in specific pages | Stale static tests |
| `test_frontend_auth_static.py::test_demo_login_switch_is_development_only` | 1 | Regex expects `isDemoLoginEnabled = () => Boolean(import.meta.env.DEV)`. The current code is stricter: `Boolean(readEnv().DEV) && VITE_ENABLE_DEMO_LOGINS === 'true'`, so demo login needs a dev build and an explicit flag | Stale test. The implementation is safer than the test, not a security regression |
| `test_staff_login_provision.py` (2), `test_staff_reconciliation.py` (1) | 3 | `src/Pages/HR/domain/hrSeed.js` no longer contains the 120-staff roster (0 `EMP-QMIS-` entries), so the loader returns 0 and the reconcile script cannot import `_import_staff_to_hr_seed` | Obsolete or data dependent: the staff roster now comes from the database import of the client sheet. Needs a decision on whether to rewrite or retire them |

Not compared against a clean checkout: the work tree has many untracked files, so `HEAD` would not reflect the same code. The classification was made by reading each failure message and spot-checking the source (`roles.js`, `sidebarLinks.js`, `apiClient.js`, `hrSeed.js`, `GatePassList.jsx`, `BookList.jsx`).

## Latest run (3 December 2026, 9 PM, coordinator and admin attendance screens, three more fixes)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_exam_schedule_and_marks_association.py tests/test_admissions.py tests/test_enroll_fee_gate.py tests/test_attendance_sync.py tests/test_attendance.py -q`: 55 passed, 0 failed. Earlier in the hour: `test_attendance`, `test_attendance_audit`, `test_attendance_sync`, `test_admin_attendance_api`, `test_academic_privacy`: 60 passed, 0 failed. The full suite was not rerun after these changes (last full run: 1000 passed, 65 failed, 6 errors, 38 skipped) |
| New or changed tests | `test_attendance_class_list_is_in_school_order` (new). The placement test now also checks that the admission detail and the admission list return the placed roll number and section. The static attendance test also requires the stale-response guard |
| Coordinator screen (browser, scratch, Grade 6-8 coordinator) | PASS. Class list was only Grade 6, 7 and 8 (A and B), matching the band. Grade 6 A showed the saved morning marks. Grade 7 A showed "Not marked yet"; `ADM-0007` was set to Absent and saved: toast shown, row in `qmis_erp_uat` (FN, Absent, manual), audit `ATTENDANCE_CREATED` and `ATTENDANCE_UPSERT` written |
| Admin screen (browser, scratch, admin account, scratch-only password) | PASS. All 34 class sections listed. Grade 7 A afternoon set to Late and saved: toast shown, row in the database (AN, Late, manual). The same student's morning row (Absent) was untouched |
| Bug found and fixed in the browser | Class list order was alphabetical (Grade 1, Grade 10, Grade 11, Grade 12, Grade 2...). Now Playhome, PKG, KG 1, KG 2, then Grade 1 to 12 |
| Bug found and fixed in the browser | Race: after switching class and session quickly, the morning answer arrived after the afternoon one and replaced it, so the afternoon list showed the morning status (Absent) and Save could have written it. The screen now ignores any roster answer that is not the latest request and clears the list while loading. Re-run: afternoon list showed "Not marked yet" and then saved correctly |
| Bug found and fixed in the browser | Admission List "Roll Number" column showed "Pending" for every student. The admission API now returns `roll_number` and `section` of the enrolled student and the list uses them. Browser after reload: ADM-0001 to ADM-0005 roll 1, ADM-0006 roll 3, ADM-0007 roll 1 |
| Not done | Principal band screen in the browser, the remaining workflows, the 65 failing static tests. `ADM-0006` keeps roll 3 in scratch from the earlier re-place bug. The clean database was never connected to; port 8000 is still stopped |

## Earlier run (3 December 2026, late night, manual attendance pass and two fixes)

| Check | Result |
|---|---|
| Command | `python -m pytest tests -q -p no:cacheprovider` from `backend` (full suite) |
| Result | 1000 passed, 65 failed, 6 errors, 38 skipped (676 s). Earlier full run on the same day: 987 passed, 75 failed, 6 errors. Failures were not compared test by test against a clean checkout |
| Failures | All 65 are static source checks on frontend files (`test_frontend_fixes_static`, `test_pro_frontend_static`, `test_file_room_frontend_static`, `test_cctv_room_frontend_static`, `test_front_office_parents_api_static` and similar), plus the staff-roster and login tests (`test_staff_login_provision`, `test_staff_reconciliation`, one CCTV login case). None is an attendance or placement test. Not fixed here |
| Attendance and placement selection | `-k "attend or placement or place or coordinator or promot"`: 115 passed, 4 failed before the changes (one attendance static test that pointed at an old screen, since updated; three unrelated frontend static checks) |
| Changes tested | New test `test_attendance_cannot_be_marked_for_a_future_date` (400). The placement test in `test_exam_schedule_and_marks_association.py` now asserts that placing a student into the section they are already in keeps the roll number. The static attendance test now checks `LiveClassAttendance.jsx` (the screen the teacher, coordinator and admin routes use) |
| Scratch browser check (port 5176, `qmis_erp_uat` only) | Teacher `EMP-QMIS-051` opened Class Attendance. The class list was Grade 4 A, 4 B, 5 A, 5 B, 6 A (matches the allocation). Grade 6 A afternoon (AN) showed the saved marks; the second student was changed to Late and saved. Toast "Attendance saved for afternoon", database row Late with source manual, audit rows `ATTENDANCE_UPDATED` and `ATTENDANCE_UPSERT` written, values still there after a reload. Unmarked students now show "Not marked yet" |
| Scratch API check after restarting the scratch backend | Re-placing `ADM-0006` in Grade 6 A returns 200 and keeps roll 3. Attendance for 2026-12-04 (future) returns 400 "Attendance cannot be marked for a future date". Attendance for today still returns 200 |
| Not done | Browser pass for the coordinator and admin attendance screens, Grade 1-5 and 6-10 coordinator band change (waiting for the principal's decision), and the remaining workflows. The clean database was never connected to; port 8000 is still stopped |

## Earlier run (3 December 2026, night, workflow suites and scratch UAT setup)

| Check | Result |
|---|---|
| Command | Each workflow file run on its own: `python -m pytest tests/<file> -q -p no:cacheprovider` from `backend`, with `DATABASE_URL=sqlite+pysqlite:///:memory:` forced in the shell as well as set inside the test files |
| Result | 14 workflow files, 112 passed, 0 failed |
| Per file | `test_admissions` 18, `test_enroll_fee_gate` 11, `test_students` 3, `test_attendance` 2, `test_admin_attendance_api` 5, `test_exams` 5, `test_exam_schedule_and_marks_association` 5, `test_exams_reportcards_analytics` 17, `test_leave` 7, `test_timetable_allocation_extended` 25, `test_tc_noc_workflow` 3, `test_parent_tc_requests` 2, `test_tc_clearance_override` 8, `test_e2e_campus_flow` 1 |
| Isolation | The tests used throwaway in-memory databases. The clean database was checked afterwards and is unchanged: 5 students, 5 admissions, 128 users, 120 employees, 0 leave requests |
| Scratch UAT setup | DONE. Dump `qmis_erp_full_20261203-190539.dump` verified (245,420 bytes, 59 table-data entries). `qmis_erp_uat` created by the user (a PostgreSQL admin login was needed) and the dump restored into it only (`pg_restore --no-owner --no-acl`, exit 0). Restored data: 59 tables, 1,624 rows, 128 users, 120 staff, 5 students, 5 admissions, 16 classes, 34 sections, 41 subjects, migration `0031_audit_review_decisions`, no demo `@qmis.edu` users, no "Demo Child" student. Scratch backend on port 8001 (production mode, own JWT secret, own upload folder): `/health` ok, both of its PostgreSQL connections are on `qmis_erp_uat`, CORS allows the scratch frontend, one staff login returned 200. Scratch frontend on port 5176 injects `VITE_API_BASE_URL=http://127.0.0.1:8001/api/v1` for that process only. Port 8000 still healthy and untouched. `.env` files not modified. The clean database was never connected to |
| Scratch UI walkthrough (started, port 5176) | The port 8000 backend (connected to the clean database) was stopped during testing, at the user's choice, so nothing in the browser can reach it. Two scratch-only throwaway logins were set in `qmis_erp_uat` (one PRM, one account assistant); the client sheet's passwords were not used or changed. A1 sign in as PRM `EMP-QMIS-103`: PASS, API 200, lands on `/front-office/dashboard`, the session is restored after a full reload. A2 add admission enquiry (Grade 6): PASS, `POST /admissions/enquiries` 201, row `AE-0001` Active in `qmis_erp_uat`, and the enquiry list shows it after a reload. Findings: sign-in takes about 5 seconds before the page moves on. Enter does not submit the sign-in form in the browser tool (the button works). The add-admission screen is a six-step form (Admission, Student, Transport, Parents, Account, Fees), not walked yet. The client staff sheet has no Front Office role: PRM and PRO hold the admission permission |
| Admission to enrollment (scratch, run through the scratch API at `127.0.0.1:8001` because the enquiry row menu was not reachable by the browser tool; screens then checked after reload) | Convert `AE-0001` to `ADM-0006`: 200, enquiry becomes Success. Enroll with no registration fee: 200, student created (Grade 6, placement pending, no section, no roll number), parent login and Grade 6 student login created. Fee gate with a 5000 fee (`ADM-0007`, Grade 7): enroll refused with 409 `fee_pending` and the student count did not change (6 to 6). Fee waiver by the account assistant: 403 (finance roles only, as designed). Waiver by the finance manager: 200. Enroll after the waiver: 200 (7 students, parent created, no student login for Grade 7). New parent and student: sign in works, every other call is blocked with `password_change_required` until the first-login password change; after the change, the parent sees the child (Grade 6, pending) and `students/me` returns the record. Admission list after a browser reload shows `ADM-0006` and `ADM-0007` as Enrolled with the 5 original students |
| Placement and attendance (scratch, through the scratch API on port 8001) | Placement: the Grade 6-8 coordinator sees `ADM-0006` and `ADM-0007` as pending, the Grade 1-5 coordinator sees none. The Grade 1-5 coordinator placing the Grade 7 student is refused (403, outside the grade band). The Grade 6-8 coordinator placed `ADM-0006` into Grade 6 A (roll 2) and `ADM-0007` into Grade 7 A (roll 1). BUG: placing `ADM-0006` a second time returned 200 and changed its roll number from 2 to 3 in the database. Attendance: the Grade 6 A English teacher (allocation `EMP-QMIS-051`) sees Grade 4, 5, and 6 A, and the Grade 6 A roster lists `ADM-0005` and `ADM-0006`. Morning and afternoon marks saved (4 rows in the database, `ADM-0005` Present then Absent shown as Half Day, `ADM-0006` Present both). The teacher opening or marking Grade 7 A is refused (403), and an invalid status is refused (400). The parent's calendar for `ADM-0006` shows Present for both sessions, and opening another child's calendar returns 404 |
| Findings | The Admission List "Roll Number" column shows "Pending" for all 7 students, including the 5 sample students who are placed (section A or B, roll 1 in the database). The convert-enquiry step leaves the registration fee blank, so the fee gate only applies when a fee is typed in the admission form. The browser tool cannot open the enquiry row action menu through a normal snapshot. Not fixed |
| Not run | Full backend suite, frontend `npm test`, the browser walk of the six-step admission form, the Account Head waiver screen, the placement and attendance screens, and the remaining workflows (timetable, exams and marks, report cards, leave, TC and NOC, admin screens, other modules) |

## Earlier run (3 December 2026, evening, C3 and C6 second pass)

| Check | Result |
|---|---|
| Focused backend | `python -m pytest tests/test_timetable_allocation_extended.py tests/test_academic_access_phase3a.py tests/test_academics_collections.py tests/test_academic_access_phase2.py -q -W ignore::DeprecationWarning -p no:cacheprovider`: 79 passed, 0 failed (before the last test was added). Then the coordinator tests alone: 5 passed |
| New tests | `test_coordinator_new_timetable_gets_free_id_when_proposed_id_is_hidden` and `test_coordinator_save_keeps_unchanged_approved_timetables_published` |
| Frontend | `npm test` 393 passed, 0 failed. `eslint` on `classTimetableData.js` clean. `vite build` passed |
| Not rerun | Full backend suite (baseline from the earlier run: 987 passed, 75 failed, 6 errors, 38 skipped) |
| C1 (coordinator save) | FAIL found in the browser, then fixed and saved: the form proposed hidden id `CTT001` and the server refused with 403. Now the server assigns the next free id. A second defect (any coordinator save reset other timetables to Pending) is also fixed. Live check: `CTT005` saved as Pending, `CTT003` and `CTT004` stayed Approved, `CTT001` and `CTT002` unchanged. The API was restarted to load the fix |
| Password reset via OTP | API MISSING. The OTP endpoints only issue a sign-in session, and `change-password` needs the current password. Passwords were not changed. Audit log shows one `OTP_CHALLENGE` and one `OTP_VERIFIED` per account (17:52) and no new `PASSWORD_CHANGED` |
| Login and link | Student and parent OTP sessions: `/auth/me` 200, roles student and parent, `must_change_password` false. `GET /parents/me/children` returns `ADM-0010` (Grade 6 A, roll 2, placed). DB: `students.parent_user_id` of `ADM-0010` is the parent account. Password login not tested |
| C3 | PASS. API as student and parent: only `CTT004` (Approved). Pending `CTT005` and the blank-class rows are not returned. Browser, fresh load: student and parent pages show the one Monday English period, Tuesday empty. DB: `CTT004` Approved, `CTT005` Pending |
| C6 | PASS. API as student and parent: `GET /exams` returns `UAT 2 Dec English` (Grade 6, approved). Browser, fresh load: both exam schedule pages list it, Grade 6 - A, 2026-12-02. Exam ID and Teacher Name columns are blank (not fixed) |
| Stopped | After C3 and C6, before D1–D6, as requested |


## Latest run (3 December 2026, academic backend suite and test-data check)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/ -q -W ignore::DeprecationWarning -p no:cacheprovider` from `backend` |
| Full suite (rerun after the fee rounding fix) | 987 passed, 75 failed, 6 errors, 38 skipped (680.81 s). The fee tests and `test_academic_privacy.py::test_attendance_calendar_scoping` pass. The remaining 75 failures and 6 errors are the pre-existing ones below. No unrelated test was changed |
| Attendance and academic files, before the fix | 8 files (`test_attendance.py`, `test_attendance_sync.py`, `test_attendance_audit.py`, `test_academic_privacy.py`, `test_academic_access_phase2.py`, `test_academic_phase4.py`, `test_parent_portal_apis.py`, `test_student_portal_apis.py`): 88 passed, 2 failed |
| Attendance and academic files, after the fix | 6 files (privacy, attendance, attendance sync, access phase 2, parent, student): 67 passed, 1 failed (the pre-existing static check below) |
| Fixed this run | `test_academic_privacy.py::test_attendance_calendar_scoping` compared the whole calendar to `{date: code}`. The `|fn` and `|an` session keys added on 3 Dec broke that equality. The test now compares day codes, and separately checks the session values. Scoping and 404/403 checks are unchanged |
| Pre-existing failures (also fail at `HEAD`) | 82 failing tests across 16 files, all failing or erroring in the `HEAD` snapshot too. Most are source-text checks of files this session did not change. Examples: `ClassAttendance.jsx` (an unrouted legacy page), `AuthContext` routes, file-upload fields, CCTV home path, staff roster loader (missing `_import_staff_to_hr_seed`) |
| Node/jiti harness | Six `ERROR`s in `test_frontend_fixes_static.py` (add-request tests) fail at setup because jiti cannot load `apiClient.js` with `import.meta`. The same errors occur at `HEAD` once `node_modules` is present. Not caused by this session |
| Fee instalment rounding | Fixed. `splitEqual` in `feePaymentSchedule.js` now returns whole rupees, with the remainder spread across the first instalments (`10000` over 3 gives `3334, 3333, 3333`). Approved by the user. The three fee tests pass (3 passed), and the full suite rerun above includes this change |
| Fixed by this session's code | Three student timetable tests that fail at `HEAD` now pass |
| Browser (3 Dec walks, with read-only PostgreSQL checks) | C3 partial (Approved timetable shows for `ADM-0010` and parent; no Pending Grade 6 A row existed). C6 pass. C7 pass. D1, D3, D4, D5, D6 pass: batch v1 (ADM-0010 85, ADM-0008 45), approvals at coordinator, principal, director, then correction v2 (ADM-0010 95) through principal and director, with v1 unchanged. D2 partial: approval recorded, denied-batch freeze not walked. F8 pass: principal promotion kept after reload, coordinator promote returns 403 and the screen redirects. H5 pass: `ATR-PA-2026-002` Approved with remark after reload. H6 pass: empty-remark decline refused and not saved, then `ATR-QA-2026-002` Rejected with remark after reload. VERIFY rows `ATR-PA-2026-001` and `ATR-QA-2026-001` unchanged |
| Findings from the walks | The ATR pages save the decision through the whole-collection PUT, so no `reviewDecision` stamp is written and the time shown is the collection save time (the untouched row shows the same time). The mark approval cards show `0 students` for a batch with 2 entries. Neither was changed. The sheet coordinator accounts have no grade band row, so their queue is empty by design |
| Browser blockers | `ADM-0008` (Grade 6 roll 1) and `ADM-0009` (now LKG): their student and parent passwords were never saved, and admin reset is staff-only, so those two cannot sign in. `ADM-0002` has no endpoint to add a login to an enrolled student (API MISSING, approved as a report), so E2 and E3 stay API MISSING |
| Not run | Frontend `npm test` and production build |

## Earlier run (3 December 2026, UAT fail fixes)

| Check | Result |
|---|---|
| `python -m pytest` weightage, timetable permission, and timetable static checks | 5 passed, 0 failed |
| Not run | Full `python -m pytest tests/ -q`, browser retest of the UAT packs |
| Previous browser result | 2 December packs 3–6: timetable, marks, student attendance, fees, outing, and teacher leave failed as recorded below |

## Earlier run (2 December 2026, UAT packs 3 to 6)

| Check | Result |
|---|---|
| Browser, port 5175 | Pack 3: 2 pass, 5 fail. Pack 4: 0 pass, 6 fail. Pack 5: 3 pass, 2 fail. F1 fail. F2 pass. F3 pass. F4 fail. F5 fail. F6–S4 not walked |
| Attendance API | Grade 5 A, 2026-12-02. `ADM-0002` morning Present, afternoon Absent, day status Half Day. `ADM-0001` Present for both sessions |
| Not run | Backend pytest, `npm test` |
| Previous automated result | Still the student-attendance run: 7 passed, 0 failed |

## Earlier run (2 December 2026, UAT pack 2)

| Check | Result |
|---|---|
| Browser, port 5175 | B1–B7 passed. `ADM-0006` placed Grade 6 A roll 1. `ADM-0007` Grade 11 stays pending. `ADM-0002` placed Grade 5 A roll 2. Teacher allocation page is unavailable. Grade band stays 1–10. `EMP-QMIS-002` is class teacher of Grade 6 A, English; a duplicate mapping is refused |
| Not run | Backend pytest, `npm test` |
| Previous automated result | Still the student-attendance run: 7 passed, 0 failed |

## Earlier run (2 December 2026, UAT pack 1)

| Check | Result |
|---|---|
| Browser, port 5175 | A1–A8 passed. `AE-0006` converted to `ADM-0006`. Enrol refused until the Account Head waiver, then the student was created with placement pending |
| Not run | Backend pytest, `npm test` |

## Earlier run (2 December 2026, UAT script)

| Check | Result |
|---|---|
| Deliverable | `docs/UAT_SCHOOL_LIFECYCLE.md` written. Results are blank until the cases are walked |
| Not run | Backend pytest, `npm test`, browser execution of the UAT script |
| Previous automated result | Still the student-attendance run below: 7 passed, 0 failed |

## Earlier run (2 December 2026, student attendance and route tests)

| Check | Result |
|---|---|
| `node --test` report-card routes and student-allocation coverage | 7 passed, 0 failed |
| Student attendance page | Signed in on port 5175. No sample subject rows. `GET /attendance/students/{id}/calendar` 200, zero days this month |
| Not run | Backend pytest, full `npm test` |

## Earlier run (1 December 2026, auditor decisions)

| Check | Result |
|---|---|
| New table | `audit_review_decisions` created on `qmis_erp_staging`. Migration `0031_audit_review_decisions` |
| Browser, process auditor | Empty decline showed "Remarks are required" and sent no request. Accept `POST /campus-audit/process/atr/ATR-PA-2026-001/decision` 200. Page shows Approved, server time, and the remark. Reload keeps Approved and hides the buttons |
| PostgreSQL | One decision row: PROCESS, ATR, `ATR-PA-2026-001`, accept, Approved, `2026-12-01 21:27:10+05:30`. `process-atr` status Approved. `quality-atr` `ATR-QA-2026-001` still Submitted |
| Isolation | Process `POST` of a quality ATR decision returned 403 |
| `pytest` audit workflows, draft persistence, P1 isolation | 30 passed, 0 failed |
| Not run | Full backend suite, `npm test`, production build |

## Earlier run (1 December 2026, Process Auditor and Quality Auditor)

| Check | Result |
|---|---|
| Browser, quality auditor on port 5175 | Schedule `PUT /campus-audit/quality-audit-schedule` 200. Save Draft `PUT /campus-audit/quality-execute-draft` 200 and `PUT /campus-audit/quality-audit-history` 200. Incomplete submit showed 18 blockers and sent no write. ATR `PUT /campus-audit/quality-atr` 200, Submitted. Escalation `PUT /campus-audit/quality-escalations` 200, Pending, id `ESC-PA-2026-001`. Empty ATR and empty escalation stayed on the form |
| Browser, process auditor on port 5175 | Schedule `PUT /campus-audit/process-audit-schedule` 200. Save Draft `PUT /campus-audit/process-execute-draft` 200 and `PUT /campus-audit/process-audit-history` 200. Incomplete submit showed 18 blockers and sent no write. Reload of Execute Audit shows `VERIFY process audit 2026-12-01`, status Draft. ATR `PUT /campus-audit/process-atr` 200. Escalation `PUT /campus-audit/process-escalations` 200, id `ESC-PA-2026-001`, Pending. History reload shows that audit and not `AUD-PA-2026-041` |
| Isolation | Quality `GET /campus-audit/process-audit-history` 403 and `PUT /campus-audit/process-execute-draft` 403. Process `GET /campus-audit/quality-audit-history` 403 and `PUT /campus-audit/quality-execute-draft` 403. The quality rows were still present afterward |
| PostgreSQL `audit_records` | One VERIFY row in each of the ten process and quality collections listed above. Server times are the `updated_at` values from those rows. No sample `AUD-*-2026-041` row |
| PostgreSQL `ops_records` | The eight verified rows remain: `MINV-2026-0001`, `MRQ-2026-0001`, `MPC-2026-0001`, `MIR-2026-0001`, `LF-2026-0001`, `VERIFY-POH-001`, `INV-001`, `REQ-CN-2026-001`. `canteen-orders` has no row |
| `pytest` draft persistence, audit workflows, P1 isolation | 29 passed, 0 failed |
| API MISSING | Auditor accept, decline, and resubmit. Evidence file upload and a separate reviewer decision were not added |
| Not run | Full backend suite, `npm test`, production build |

## Earlier run (1 December 2026, remediation verification)

| Check | Result |
|---|---|
| Browser, maintenance manager on port 5175 | Spares, requests, purchase, and requirements saved through the UI. `PUT` 200 on `maint-inventory`, `maint-requests`, `maint-procurement`, `maint-inventory-requirements`. Campus maintenance shows API MISSING and has no save |
| Browser, housekeeping manager | Lost-and-found empty save stayed on the form. Complete save `POST /ops/lost-found` 201, id `LF-2026-0001`. `PUT /ops/hk-lost-found` 400. `PUT /ops/maint-inventory` 403 |
| Browser, canteen manager | Menu `PUT /ops/canteen-menu` 200. Inventory empty name blocked, then `PUT /ops/canteen-inventory` 200. Request `PUT /ops/canteen-requests` 200, status Pending. Order review blocked; no order request. Cross-role `GET`/`PUT` of maintenance and lost-and-found returned 403 |
| PostgreSQL `ops_records` | One VERIFY row each in the seven collections above, plus `LF-2026-0001` in `hk-lost-found`. `canteen-orders` has no row. Rows were created by the UI, not by SQL |
| Refresh | Menu, inventory, and requests still show the saved rows after a full page load |
| `pytest` ops collections, lost-found, role-portal | 38 passed, 2 failed. Both failures are the existing CCTV home path, outside this pass |
| Not run | Full backend suite, `npm test`, production build |

## Earlier run (1 December 2026, evening verification)

| Check | Result |
|---|---|
| Browser, signed in on port 5175 | Canteen, Housekeeping, Maintenance, Process Auditor, Quality Auditor screens opened against the running API |
| PostgreSQL `qmis_erp_staging` | No `canteen-*`, `hk-*`, `maint-*`, `process-*`, or `quality-*` rows after the walk. Announcements table count 0. The rejected housekeeping save did not insert a row |
| `pytest` ops, audit, announcements, role-portal suites | 30 passed, 2 failed. Both failures are the CCTV home path, outside these five roles |
| `npm test` | 391 passed, 2 failed. Failures are student report-card routing and student-allocation unavailable-workflow copy |
| `npm run build` | Passed in 1m 19s, with existing chunk and directive warnings |

## Earlier run (1 December 2026, evening)

| Check | Result |
|---|---|
| Backend pytest | Not run. This pass only changed frontend screens for canteen, housekeeping, maintenance, and the two auditor roles |
| Editor diagnostics on the edited screens | No linter errors |
| Not verified | Signed-in click-through of those five roles |

## Earlier run (1 December 2026, afternoon)

| Check | Result |
|---|---|
| `pytest` `test_teacher_shared_reads_succeed`, `test_junior_classes_cannot_get_a_student_login`, `test_class_name_grades.py` | 10 passed, 0 failed |
| Same morning: exam timetable permission, class-name helpers, and the route strings the workflow needs | Teacher create-and-submit and the restored placement and timetable routes passed. `test_no_hardcoded_result_figures_or_demo_class_bypass_remain` still fails on `80.25` in `ResultDetails.jsx`, which this pass did not change |
| Not run | Full backend suite |

## Earlier run (1 December 2026, morning)

| Check | Result |
|---|---|
| Backend `pytest` on `test_academics_collections.py`, `test_timetable_allocation_extended.py`, `test_academic_access_phase2.py`, `test_academic_access_phase3a.py` | 78 passed, 0 failed |
| `npm test` | 393 passed, 0 failed |
| `vite build` | Passed after the timetable changes |
| Archify diagram checks (join-school, exam-cycle) | Both passed all four gates |
| Not verified | Live signed-in Principal timetable save |

The earlier timetable failures from 30 Nov are fixed. The new `test_owner_can_mark_extra_class_conducted_with_patch` passes.

---

## Earlier run (30 November 2026)

**Updated:** 2026-11-30 (Night — QMIS Academic Module End-to-End Audit)
**Context:** IRUL UI (`http://localhost:5173`) on QMIS FastAPI (`http://127.0.0.1:8000`) & PostgreSQL `qmis_erp_staging` (Alembic head `0030_communication_groups`, 58 tables). Zero code or DB mutations made during the audit.

## Latest End-to-End Academic Audit Verification (30 Nov Night)

### Summary Matrix

| Suite / Check | Command / Scope | Result | Notes |
|---|---|---|---|
| Frontend Unit & Integration Tests | `npm test` (`node --test "src/**/__tests__/**/*.test.js"`) | **393 passed, 0 failed** (3.87 s) | Covers `academicDashboard`, `markEntryWorkspace`, `lessonPlanWorkspace`, `reportCardAndEscalationFixes`, `studentGuardianDashboard`, `extraClassRules`, `admissionsApiDates`, `classLabel`, `rolePermissions`, `actionPermissions` |
| Vite Production Build | `npx vite build` | **Passed** (`exit 0`, 2m 51s) | Clean bundle; only pre-existing Rolldown warnings (`"use no memo"`, dynamic/static imports) |
| ESLint (Full Repo) | `npm run lint` (`eslint .`) | **566 problems** (541 errors, 25 warnings) | Pre-existing across repo |
| ESLint (Academic Scope) | `npx eslint src/Pages/Principal/TeacherAllocation ... src/services/*` | **116 problems** (116 errors, 0 warnings) | Pre-existing (`react-hooks/set-state-in-effect`, `preserve-manual-memoization`, `react-refresh/only-export-components`, `no-unused-vars`) — 0 new audit edits |
| Backend Academic Pytest Suites (29 files) | `python -m pytest tests/test_academics_collections.py tests/test_timetable_allocation_extended.py ... tests/test_e2e_campus_flow.py -q -p no:cacheprovider` | **237 passed, 3 failed** (205.58 s) | All 237 API/RBAC/isolation/calculation tests passed; the 3 failures are pre-existing static checks in `test_timetable_allocation_extended.py` (`ClassTimetableList` delete, `extraClassData` PATCH, Admin timetable/extra-class wiring) confirming actual audit findings |
| Backend Full Pytest Suite | `python -m pytest tests/ -q -p no:cacheprovider` | **971 passed, 88 failed, 6 errors, 38 skipped** (760.16 s) | Matches baseline (`969 -> 971` with `+2` `test_class_name_grades.py`, 0 new regressions); 88 pre-existing failures include 18+ static Academic frontend wiring checks (`test_attendance_sync`, `test_file_fields_uploads`, `test_frontend_class_details_static`, `test_frontend_fixes_static`, `test_timetable_allocation_extended`) |
| Live Browser + API + PostgreSQL Audit | `cursor-ide-browser` + `:8000` Bearer RBAC + SQLAlchemy inspection across `superadmin`, `admin`, `principal`, `director`, `jointdirector`, `coordinator`, `teacher`, `student`, `parent` | Verified (Read-Only) | Confirmed `rd` (`ROLE NOT CONFIGURED`), `Grade 5-A` teacher scope (`2` students, `rc_demo=403`, `rc_xint=200`), student/parent isolation (`ADM-DEMO-001` `200` vs `ADM-0001` `404`), and identified browser-storage/disconnected UI screens listed in `daily-work-report.md` |

---

## Previous Session Checks (30 November 2026)

| Check | Result |
|---|---|
| `vite build` | Pass (built in about 66 s) |
| `npm test` (`node --test`) | 390 passed, 0 failed (30 Nov, after the extended class change; 5 new tests in `extraClassRules.test.js`) |
| `eslint` on `src/Pages/Teacher/ExtraClass` and `src/Pages/Coordinator/ExtraClass` (30 Nov) | Clean |
| `vite build` (30 Nov, after the extended class change) | Pass |
| Backend `pytest` on academics suites (30 Nov): `test_academics_collections.py`, `test_timetable_allocation_extended.py`, `test_academic_access_phase2.py`, `test_academic_access_phase3a.py` | 74 passed, 3 failed. Failures are static source-text checks: `test_frontend_timetable_delete_and_server_scope_wired` and `test_orphan_demo_timetable_and_extended_class_pages_reuse_live_components` (Admin timetable pages, not changed this session, failing before), and `test_frontend_extended_class_save_uses_update_api` (expects PATCH and DELETE helpers in the extended class data, which Create and Mark-as-Conducted do not use; Edit and Delete are not built yet) |
| Backend `pytest tests/test_class_name_grades.py` (30 Nov) | 2 passed. Playhome, PKG, KG 1 and KG 2 stay pre-primary and are not rewritten as Grade N |
| Frontend `admissionsApiDates.test.js` (30 Nov) | 4 passed, including Playhome, PKG, KG 1 and KG 2 using the parent login only |
| `vite build` (30 Nov, after connecting the admission screens) | Pass (built in about 70 s) |
| `npm test` (30 Nov, after the dropdown change to server data) | 393 passed, 0 failed (3 new tests in `classLabel.test.js`). One existing test file first failed to load because a new import lacked the `.js` extension; fixed |
| `eslint` on the 25 files changed for the dropdowns (30 Nov) | Clean |
| `vite build` (30 Nov, after the dropdown change to server data) | Pass (built in about 77 s) |
| Database counts behind the dropdowns (staging, read-only, 30 Nov) | 16 classes, 36 sections, 36 subjects, 123 HR employees; teacher roster rule matches about 73 people; 8 coordinator designations match the 8 coordinator logins. Screens were not clicked through in a browser |
| `npm test` (30 Nov, after the Principal grades and sections fix) | 390 passed, 0 failed |
| `vite build` (30 Nov, after the Principal grades and sections fix) | Pass |
| `eslint` on the Principal timetable and teacher allocation files (30 Nov) | No new errors. Remaining 3 errors were already in the code (unused `inputClass` in `TeacherAllocationForm.jsx`, two `set-state-in-effect` rules in `TeacherAllocationForm.jsx` and `useClassCatalogOptions.js`) |
| `eslint` on the changed admission, enquiry, portal and Student Database files | No new errors. Remaining errors are in code that was already there (unused imports in `userDatabaseIntegrator.js`, `Date.now` in the local demo clearance tab, an effect and export rule in `ParentChildContext.jsx`, an unused import in `mockAdapter.js`) |
| `eslint` on `SignIn.jsx`, `staffDirectoryLocal.js`, `enterpriseUserDirectory.js` | Clean |
| `eslint` on the changed Finance files | Clean except 2 pre-existing `react-refresh/only-export-components` errors in `DayBookTab.jsx` (exports that were already in the file) |

- New frontend tests (30 Nov): `admissionsApiDates.test.js` (4 tests: a picked date is sent as the same day in India time, ISO and DD-MM-YYYY strings pass through, the created timestamp is kept, student login only from Grade 6) and one added draft test (the student login password is never kept in a draft). No test was deleted.
- Admission screens in the browser against the live API and PostgreSQL (30 Nov, Front Office `prm`, Account Head, then the parent and student test logins; test data labelled "ScreenTest"):
  - Passed: enquiry `AE-0005` saved and kept after reload; Convert opened the prefilled admission form; admission `ADM-0005` saved with a 5000 fee; list, View and Edit loaded from the server; Finance waiver recorded with a reason; Enrol succeeded; the student appears in Student Database with the admission number, "Grade 10" and Active; parent and student logins accepted, forced password change completed, new password works, old one refused; student dashboard shows the real student; parent dashboard shows the real child. PostgreSQL confirms every record (enquiry Success and linked, admission Enrolled, student `ADM-0005`, two users, the waiver, the `ADMISSION_FEE_WAIVED` audit row).
  - An enrolled admission refused an edit with "Enrolled admissions cannot be edited." (server message shown on the form).
  - Found and fixed during the run: birth date saved one day early, Edit form showing 1936/1916, empty Created column, UUID shown as Student ID, "Grade Grade 10", stale draft opening the Edit form, parent seeing no child, student seeing the demo student.
  - Not seen on screen: the refusal message when Enrol is pressed with the fee unpaid (the row correctly stayed unenrolled; message not captured). Not run: Finance collecting a real registration fee (no screen for it yet); delete (the server has no delete route); the parent "Switch Child" card with two children.
  - Still demo data for a new student: Student Database profile figures (fees, attendance, performance) and the student and parent dashboard numbers.
- Batch 4 test changes: one new test in `financialContext.test.js` checks that reversal and narration go through `reverseTransactionApi` and `editNarrationApi`, that the day-book dialog awaits the server, that no success text is shown before it, and that the bank reconciliation text no longer says reversals are unconnected. No test was deleted.

- Batch 3 test changes. The old checks pinned "Payment link unavailable" and "no payment link in Fee Collection". They were rewritten, not deleted, to check server-backed behaviour: "Create payment link", `await generatePaymentLink(`, sending receipts through the server, and no "browser-stored" text in Bank reconciliation. The Batch 2 approvals check was adjusted to the shared server-action helper. The new tests check two things. First, all four actions go through the server, with no mock toasts and no made-up bounce list. Second, a delivery is reported as "sent" only when the provider confirms it.

- Browser spot checks against the live API on `:8000` (first batch of routes per role only):

| Role | Routes loaded | Crashes | Notes |
|---|---|---|---|
| HR | 10 | 0 | Pages load through the new HR layout; reads go to `/api/v1`. The same pages threw "HR API is not ready" before the layout fix. |
| Super Admin | 10 | 0 | Activity monitoring no longer crashes after the data-shape fix. |
| Admin | 7 of 10 (3 skipped by the time limit) | 0 | |
| Account Head | 9 of 10 (1 skipped by the time limit) | 0 | Budget, approvals and similar pages make no module API calls (still local). |

- Librarian (28 Nov): add book, register member, issue (second issue refused by the server's limit), return, then a full reload and database check all passed. Dashboard, Workspace, Issue Book, Members and Book Requests render with no crash and no error banner.
- HR (28 Nov evening): submitted a claim, moved it through two workflow steps, reloaded, and checked `hr_records` in PostgreSQL. Child Concession loaded students from the API. `npm test` 376/376, `vite build` passes. `pytest -k hr`: 73 passed, 10 skipped, 1 failed. The failure (`test_star_of_the_month_browse_button_still_uploads_through_files_api`) is not from this change: the IRUL `SomMatrixPage.jsx` has no Files API upload, in the backup or at `HEAD`. The test was not deleted.
- Finance first slice (28 Nov night, Account Head): collected Rs 100 on an overdue instalment (receipt `REC-0007`), reloaded, and compared every Finance collection in PostgreSQL before and after: only the transaction, receipt, instalment, ledger, day-book, cash-book, audit and number sequence changed. Added a fine rule from Settings (only `PUT /finance/fineRules` was sent, only `fineRules` changed), forced a 403 on the next save (error shown, screen reverted, nothing stored), then removed the test rule. `npm test` 376/376 (one assertion about the removed reset button was rewritten, none deleted), `vite build` passes. Not exercised in the browser: reprint, cheque settlement and the other blocked actions, and the student payment error.
- Finance approvals (28 Nov late night):
  - Account Head approved, rejected and returned labelled test requests (`ZZ-VERIFY-*`) on the page. Each was one `POST /api/v1/finance/actions/decide-approval` with 200.
  - Over-limit approval refused (403, row unchanged). A forced network failure showed an error and no success.
  - Reload kept every decision.
  - Direct API misuse refused: 409 for re-deciding, 400 for no reason, 403 for changing a decision through a save.
  - PostgreSQL has the status, history, Finance audit entries and `audit_logs` rows for all five; the existing approved purchase order is unchanged.
  - Finance Assistant sees "not available for your role". Their direct API refusal is covered by the backend test, not run on staging.
- Finance Batch 3 (28 Nov late night, Account Head):
  - Created payment link `PAY-0002` for ₹1 (`gateway-intent` 200, labelled demo) and sent it by email (`send-payment-link` 200, "demo outbox, nobody received it").
  - Collected two ₹1 cheques (`TXN-0017`, `TXN-0018`). Cleared both (`settle-cheque` 200 each), then bounced `900302` with a reason (200).
  - Sent `REC-0007` by email and WhatsApp (200, demo outbox). An invalid email showed "Not sent: Missing or invalid recipient email".
  - Forced network failures on `gateway-intent` and `settle-cheque` showed an error, no success, and no change.
  - "Confirm bounce" stays disabled with no reason. A held receipt cannot be sent.
  - The reload kept everything. PostgreSQL shows the cheque statuses, the instalment at ₹101 paid (the bounced cheque's ₹1 given back), the receipt statuses and delivery status, the open demo link with its `payment-intent` row, and seven `audit_logs` rows.
  - Finance Assistant opened Bank reconciliation and Fee Collection. Their permission to settle is covered by the backend test.
- Finance Batch 4 (29 Nov, Account Head and Finance Assistant):
  - Reversed the staging test payout `PV-0016` with a reason. A forced network failure showed an error and no success; the real call succeeded and survived a reload. PostgreSQL shows contra rows beside the originals and one `FINANCE_LEDGER_REVERSED` audit row.
  - Narration on the ZZ-VERIFY cheque entry `TXN-0017`: no reason gave an inline error with no request; with a reason the server saved it and PostgreSQL has one `FINANCE_NARRATION_CHANGED` row, with amount and direction unchanged.
  - Finance Assistant: Day Book has 0 Edit narration and 0 Reverse buttons.
  - Not run: the direct API refusal as Finance Assistant (covered by the backend test); the TXN-0018 backfill (not done, needs approval).
- Attendance & Leave was proven end to end: create, approve, read back and PostgreSQL persistence (LR-0002).
- Not yet run: the browser sweep for the other 27 roles, and create / read-back / database checks for the other swapped modules.

## Backend (`backend`)

| Run | Passed | Failed | Errors | Skipped |
|---|---|---|---|---|
| `pytest tests/ -q` (full suite, 30 Nov evening, after connecting the admission screens; backend code unchanged) | 969 | 88 | 6 | 38 |
| `pytest tests/ -q` (full suite, 30 Nov morning, `-p no:cacheprovider`) | 969 | 88 | 6 | 38 |
| Academic suites (30 Nov) | 99 | 0 | 0 | 12 |
| `test_admissions.py` (30 Nov evening) | 18 | 0 | 0 | 0 |
| `pytest tests/ -q` (full suite, after Finance Batch 4) | 968 | 89 | 6 | 38 |
| `test_finance_ledger_actions.py` (Batch 4, 5 tests) | 5 | 0 | 0 | 0 |
| `pytest tests/ -q` (full suite, after Finance Batch 3) | 963 | 89 | 6 | 38 |
| Finance and integration suites (`test_finance_cheques_receipts_links`, `test_finance_actions`, `test_receipt_integrity`, `test_demo_integrations`, `test_integrations_ready`, `test_finance`, `test_e2e_campus_flow`, `test_finance_approvals_governance`, plus the static payment-link test) | 61 | 0 | 0 | 0 |
| `pytest tests/ -q` (full suite, re-run after Finance approvals) | 956 | 90 | 6 | 38 |
| Finance suites (`test_finance_approvals_governance`, `test_finance_actions`, `test_e2e_campus_flow`, `test_phase1_finance_foundation`, `test_finance_assistant_ui_access`) | 24 | 0 | 0 | 0 |
| `pytest tests/ -q` (full suite, earlier today, after the Finance first slice) | 948 | 90 | 6 | 38 |
| Same static and wiring tests with the 79 files temporarily put back to their pre-switch versions | 198 | 88 | 6 | 12 |

- 30 Nov evening: the backend was not changed, and the full-suite counts are identical to the morning run. Two of the 88 failures have "admission" in their name (`test_admission_transport_fields_accept_typed_values`, `test_admission_form_round_trips_the_referral`). They read page source for a `<datalist>` and a `<ReferralInfo` that the IRUL admission form has never had (the committed `AddAdmission.jsx` has no `ReferralInfo` either), so they are not caused by this work.
- Finance Batch 3 added `test_finance_cheques_receipts_links.py` (6 tests, all passing):
  - a bounce after clearance gives the instalment balance back, sets the receipt to Bounced, keeps the reason on the cheque and writes `audit_logs` rows;
  - a bounce needs a reason;
  - a bounce before clearance leaves the instalment unpaid;
  - the same status twice is refused (409);
  - Finance Assistant can settle and a student cannot (403);
  - a held receipt cannot be sent (409), and an issued one is sent with `delivered: false` and an audit row;
  - an open link is sent (and marked demo) and a paid link is refused (409).
- `test_payment_link_is_awaited_before_the_modal_opens`, a static test that failed before, now passes. That is why the full suite has 89 failures instead of 90. There are no new failures.
- Finance approvals added 8 backend tests, all passing:
  - no limit set: refused;
  - over the limit: refused, and history plus audit are written for a decision within the limit;
  - a category limit overrides the general one;
  - reject and return need a reason;
  - nobody decides their own request;
  - a save cannot decide, change or remove approvals;
  - Finance Assistant cannot decide or save;
  - the limits are listed.
- Existing tests: two needed an approval limit configured before approving, and `test_finance_actions.py` now starts each test on a fresh in-memory database, because a decision left by one test was leaking into the next. No test was deleted.
- The remaining 89 failures and 6 errors were there before Batch 3. None of them is in a Finance file changed today. Of the 89 failures, 87 plus the 6 errors are in tests that read `src/` files (`*_static.py`, timetable and class-details wiring, role-portal checks). They fail the same way with the pre-switch files, so today's switch did not add any. They assert how the QMIS pages are written and need to be reconciled with the IRUL UI.
- Other failures: staff roster / reconciliation tests (they need `docs/_import_staff_to_hr_seed.py` and the client Excel files, which are not in this checkout), and a handful of others (central admin accounts, attendance sync, file uploads) that I have not investigated yet.
