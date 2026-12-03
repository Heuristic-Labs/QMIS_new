# QMIS / IRUL School ERP — Complete Role-Wise & Module-Wise Audit Tracker

**Generated:** 2026-12-03  
**Repository:** `c:\karan\irul`  
**Branch:** `wip/2026-11-30-principal-catalogue` (HEAD `e95f59b`, working-tree academic & audit fixes preserved)  
**Frontend:** `http://127.0.0.1:5175` (`VITE_USE_MOCK=false`, `apiClient.js` API flags default ON when signed in)  
**Backend:** `http://127.0.0.1:8000` (FastAPI, 266 OpenAPI paths, 32 routers mounted)  
**Database:** PostgreSQL `qmis_erp_staging` (`alembic_version = 0030_communication_groups`; 59 tables, `audit_review_decisions` exists)  
**Integrations State:** `ENVIRONMENT=development`, `INTEGRATIONS_MODE=demo` (`SMTP` & `WhatsApp` write to `backend/uploads/demo_outbox.jsonl` unless `INTEGRATIONS_MODE=live`), `Razorpay` keys not configured (`NOT_CONFIGURED`).

---

## Status Definitions

| Status | Meaning |
|---|---|
| **LIVE** | Connected to FastAPI + PostgreSQL, verified in browser (including full page reload) and verified in database with zero fake fallback data |
| **PARTIAL** | Backend API exists or partial wiring done, but UI still uses local/mock data for part of the workflow, lacks one workflow step, or failed partial checks |
| **API MISSING** | Backend endpoint, schema, or server persistence does not exist yet (UI honestly discloses local/pending state or blocks fake saves) |
| **BLOCKED** | External provider credentials, test account access, or explicit user approval needed before verification can complete |
| **NOT TESTED** | Code exists (wired or local) and awaits batch browser + API + DB verification |

---

## Execution Batches

1. **Batch 1 — Super Admin** *(Completed & Browser+DB Verified; moving to Batch 2)*
2. **Batch 2 — Admin & RBAC / Academic Setup** *(Active next)*
3. **Batch 3 — Academic Modules (Admissions -> Enrollment -> Classes -> Timetable -> Exams -> Marks -> Report Cards -> Attendance -> Leave -> Parent/Student Portals)**
4. **Batch 4 — Non-Academic Modules (Finance, HR, Library, Transport/Driver, Hostel, Gate/Visitors, Stores, Canteen, Housekeeping, Maintenance, IT Support, Auditors, Joint Directors, PRO, File Room, CCTV, Integrations)**
5. **Batch 5 — Cross-Role Integration & Final Client UAT**

---

## 1. Global Shell & Shared Cross-Role Modules

| Module / Route | Frontend Path(s) | Backend API / DB Table | Current Status | Notes / Gaps Found | Batch |
|---|---|---|---|---|---|
| Authentication & Password Change | `/signin`, `/change-password`, `AuthContext.jsx` | `/api/v1/auth/login`, `/me`, `/change-password`, `/logout` (`users`, `audit_logs`) | **LIVE** (Dec 3 UAT) | OTP sign-in works in `dev`; **OTP password reset (`forgot password -> set new password`) is `API MISSING`** | 1 / 5 |
| Global Header Profile (`/my-profile`) | `src/Pages/Common/Profile/MyProfilePage.jsx` | `/api/v1/auth/change-password` only | **PARTIAL** | Password change is live; Personal/Documents/Attendance/Leave/Activity/TC/Relieving tabs still read hardcoded/localStorage data (`ENTERPRISE_EMPLOYEES`, `hrStore`, `tcRequestData`) | 2 / 4 |
| Global Settings (`/settings`) | `src/Pages/Common/Settings/EnterpriseSettingsPage.jsx` | None | **API MISSING** | Pure React state (`Dr. Kavita Sharma`, toggles, RBAC/notification placeholders) — no server persistence | 1 / 2 |
| Global Approval Center (`/approvals`) | `src/Pages/Common/Approvals/ApprovalCenterPage.jsx` | `/api/v1/approvals/inbox` exists | **PARTIAL** | Component still renders hardcoded `INITIAL_APPROVALS` instead of `/api/v1/approvals/inbox`; Super Admin uses `/super-admin/approvals` (`/activities`) | 1 / 2 |
| Academic Calendar (`*/academic-calendar`) | `src/Common/AcademicCalendar/AcademicCalendarPage.jsx` | `/api/v1/calendar` (`calendar_events`, 17 rows) | **LIVE** (Batch 1) | Wired `AcademicCalendarPage.jsx` to `hydrateCalendarFromApi`, `createCalendarEventViaApi`, `deleteCalendarEventViaApi`; verified 17 events on `/super-admin/academic-calendar` matching PostgreSQL | **1** |
| Escalations (`*/escalation-management/*`) | `src/Common/EscalationManagement/*` | `/api/v1/escalations` (`escalations`, 0 rows) | **LIVE** (Batch 1) | Wired `EscalationListPage`, `AddEscalationPage`, `ViewEscalationPage` to live API helpers; verified `/super-admin/escalation-management` (`0` rows matching DB) | **1** |
| Task Management (`*/task-management/*`) | `src/Common/TaskManagement/EnterpriseTaskWorkspace.jsx` | `/api/v1/tasks` (`tasks`, 0 rows) | **LIVE** (Batch 1) | Wired `EnterpriseTaskWorkspace.jsx` to `hydrateTasksFromApi`, `listTasksApi('all')` for leadership, `listTaskAssigneesApi`, `assignTasksViaApi`, `setTaskStatusViaApi`, `getTaskApi`; verified live `Admin` assignee dropdown from PostgreSQL | **1 / 2** |
| Announcements (`*/announcement*`) | `src/Common/Announcement/AnnouncementListView.jsx` | `/api/v1/announcements` (`announcements`, 0 rows) | **LIVE** (Batch 1) | Verified `/super-admin/announcement` against PostgreSQL (`0` matching rows, live create/filters wired) | **1 / 2** |
| Communication / Chat (`*/communication/*`) | `src/Common/Communication/CommunicationPage.jsx` | `/api/v1/communication` (`conversations`, 0 rows) | **LIVE** (Batch 1) | Verified `/super-admin/communication/inbox` in browser (`0` conversations matching DB); multi-role thread E2E in Batch 5 | **1 / 5** |
| Notifications (`*/notifications`) | Role `Notifications.jsx` + header bell | `/api/v1/notifications` (`notifications`, 56 rows; `0` for `superadmin`) | **LIVE** (Batch 1) | Verified `/super-admin/notifications` (`Connected to school notification inbox`, `0` items matching `superadmin` DB count) | **1 / 2** |
| Attendance & Leave (`*/attendance-and-leave`) | `src/Common/AttendanceAndLeave/AttendanceAndLeaveWorkspace.jsx` | `/api/v1/hr/attendance*`, `/api/v1/leave-requests*` | **PARTIAL** | Hydrates `mine`, `received`, `all`, `/hr/attendance*`; verified `/super-admin/attendance-and-leave` (`0` staff attendance rows in DB); full apply->approve->reload check in Batch 3/4 | **1 / 4** |
| Lost & Found (`*/lost-and-found`) | `src/Common/LostAndFound/LostAndFoundWorkspace.jsx` | `/api/v1/ops/lost-found` (`ops_records`) | **NOT TESTED** | Verified for Housekeeping on Dec 1 (`LF-2026-0001`); needs multi-role verification in Batch 1/4 | **1 / 4** |
| Hostel Workspace (`/hostel-warden/*`, `*/hostel`) | `src/Common/Hostel/HostelManagementWorkspace.jsx` | `/api/v1/ops/hostel-*`, `/api/v1/front-office/hostel-gate-passes` | **PARTIAL** | Hostel assignment saved in `ops_records` (`VERIFY-POH-001`), but central fee invoice creation & outing approvals across roles need Batch 3/4 check | **3 / 4** |
| Enterprise Stores & Procurement (`*/stores-procurement`) | `src/Common/StoresProcurement/*` | None (`localStorage` only) | **API MISSING** | Uses `storesProcurementData.js` (`localStorage`); Stationery Store Manager has separate `/ops/inventory` & `/ops/store-*` endpoints | **1 / 4** |
| Enterprise Physical File Room (`*/file-room`) | `src/Common/FileRoom/*` | None (`localStorage` only) | **API MISSING** | Uses `fileRoomData.js` (`localStorage`); File Room role needs audit in Batch 4 | **1 / 4** |
| Enterprise Dept Ticketing (`*/department-ticketing`) | `src/Common/DepartmentTicketing/*` | None (`localStorage` only) | **API MISSING** | Uses `departmentTicketingData.js` (`localStorage`) | **1 / 4** |
| Enterprise Activity Monitoring (`*/activity-monitoring`) | `src/Common/EmployeeActivityMonitoring/*` | None (`localStorage` only) | **API MISSING** | Uses `employeeActivityMonitoringData.js` (`localStorage`) | **1 / 4** |
| Enterprise Audit Observations (`*/audit-observations`) | `src/Common/AuditObservations/*` | Partial (`/campus-audit` separate) | **PARTIAL** | `AuditeeObservationsWorkspace` still reads local `observationsData` rather than `campus-audit` APIs | **1 / 4** |
| Enterprise Staff Relieving (`*/staff-relieving`) | `src/Common/Relieving/StaffRelievingWorkspace.jsx` | Partial (`/hr/portal/exits`, `/tc-requests`) | **PARTIAL** | Reads local `hrStore` & `tcRequestData` rather than server exit/TC endpoints | **1 / 4** |
| Enterprise Reports & Analytics (`*/reports-analytics`) | `src/Common/ReportsAnalytics/UniversalReportsAnalyticsWorkspace.jsx` | None | **API MISSING** | Renders static `ROLE_REPORT_SUITES.sampleData` | **1 / 4** |
| Visitors (`*/visitors` in Enterprise ops) | `src/Common/Visitors/VisitorsWorkspace.jsx` | None (in-memory/local; GateKeeper has `/ops`) | **PARTIAL** | `VisitorsWorkspace` uses local `gatePassSecurityData`; Gate Keeper routes use `/ops/gate-visitors` | **1 / 4** |

---

## 2. Role-Wise Inventory (All 34 Backend Roles / 31 Frontend Portals)

### Batch 1 — Super Admin (`superadmin` — `/super-admin/*`) — **BATCH 1 COMPLETED**

| Module / Route | Frontend File | Backend / DB | Verified Status | Evidence & Notes |
|---|---|---|---|---|
| Dashboard (`/super-admin/dashboard`) | `SuperAdmin/Dashboard/Dashboard.jsx` + `liveDashboardLoader.js` | `/admin/dashboard`, `/finance/state`, `/students`, `/hr/portal/employees`, `/admin/users`, `/activities`, `/ops/audit-findings`, `vehicles`, `inventory` | **LIVE** | Browser + DB verified (`17` students, `123` employees, `₹9,699` pending fees, `79.3%` fee collection after `netAmount`/`feeAmount` fix, `₹86,151` revenue, `₹2.3L` expenses, `0` findings/approvals/vehicles) |
| User Creation (`/super-admin/user-creation/*`) | `AdminUsersList.jsx`, `CreateAdminUser.jsx`, `ViewAdminUser.jsx` | `/api/v1/admin/users*` (`users`, `user_profiles`) | **LIVE** | Browser + reload verified: list shows `120` accounts (`120` active, `0` inactive, `120` custom), detail `/view/HKM-0004` shows live account + `PATCH /admin/users/{id}` status & password reset |
| Role / Module Permissions UI | `ViewAdminUser.jsx` (`AdminPermissionsPanel.jsx`) | `GET /admin/roles`, `GET /admin/roles/{code}/permissions` (`roles`, `role_permissions`) | **API MISSING** (writes) | Read-only role matrix verified; module checkboxes explicitly marked preview-only (`Module map (informational)`); per-module user grants not in schema |
| Campus Management (Multi-campus CRUD) | N/A (`campuses` table only) | None (`campuses` has 1 row, no endpoint) | **API MISSING** | Single-campus staging DB; no campus CRUD endpoints in backend or UI |
| Student Database (`/super-admin/user-database/students*`) | `SuperAdmin/UserManagement/StudentDatabase/StudentsList.jsx`, `ViewStudent.jsx` | `/api/v1/students*` (`students`, 17 rows) | **LIVE** | Replaced mock `STUDENTS_LIST`; browser verified `17` live students (`Grade 5..11, LKG`) and detail `/view/ef704290-41cf-445c-b88d-3b4105fe0911` (`Demo Child Sharma` / `ADM-DEMO-001`) |
| Employee Database (`/super-admin/user-database/employees*`) | `SuperAdmin/UserManagement/EmployeeDatabase/EmployeesList.jsx`, `ViewEmployee.jsx` | `/api/v1/hr/portal/employees` + `/api/v1/admin/users` (`123` rows) | **LIVE** | Replaced mock `EMPLOYEES_LIST` + fake passwords; browser verified `123` entries & detail `/view/EMP-COO-001` (`Campus Coordinator`) |
| Student Attendance (`/super-admin/attendance/students/list`) | `SuperAdmin/Attendance/Students/StudentsList.jsx` | `/api/v1/attendance*`, `/api/v1/masters/*` | **LIVE** | Replaced static mock attendance; browser verified `2` live records for `2026-12-02` (`100%` Present, read-only) |
| Attendance & Leave (`/super-admin/attendance-and-leave`, `/attendance/employees`, `/leave-request/received`) | `AttendanceAndLeaveWorkspace.jsx`, `ViewReceivedLeaveRequest.jsx` | `/api/v1/hr/attendance*`, `/api/v1/leave-requests*` | **PARTIAL** | Browser verified hydration (`Total Staff: 0` because `/hr/attendance` has 0 biometric/HR rows in DB); full apply->approve E2E tested in Batch 3/4 |
| Gate Pass (`/super-admin/gate-pass*`) | `GatePassList.jsx`, `ViewGatePass.jsx` | `/api/v1/front-office/*` (`front_office_records`) | **LIVE** | Browser verified `Gate Pass Oversight` (`Connected to Front Office Gate Passes (PostgreSQL)`) |
| Transport Overview (`/super-admin/transport-overview`) | `TransportOverview.jsx`, `transportOverviewData.js` | `/api/v1/ops/transport-*` (`ops_records`) | **LIVE** | Replaced static transport mocks; browser verified `Active Routes: 1`, `Fleet Vehicles: 0`, `Active Drivers: 1 / 1` matching `ops_records` |
| Finance Overview & Subsections (`/super-admin/finance/*`) | `FinanceOverview.jsx`, `FinanceSectionList.jsx` | `/api/v1/finance/state` (`finance_records`) | **LIVE** | Replaced static mocks; browser verified `/overview` (`₹9,699` pending, `₹86,151` inflow, `8` receipts, `5` expenses) and `/fees` (`3 / 21` grades, `4` fee structures, `6` installments) |
| Audit Reports (`/super-admin/audit-reports/*`) | `AuditReportsOverview.jsx`, `AuditReportsSectionList.jsx`, `liveAuditReports.js` | `/api/v1/campus-audit/*`, `/api/v1/ops/audit-findings` | **LIVE** | Replaced static compliance trend; browser verified `/overview` & `/compliance` (`0` audit findings matching PostgreSQL `audit-findings = 0`) |
| Activity Logs (`/super-admin/activity-logs/*`) | `ActivityLogList.jsx`, `ViewActivityLog.jsx`, `liveAuditLogs.js` | `/api/v1/audit-logs*` (`audit_logs`) | **LIVE** | Wired all 6 log tabs + detail view; browser verified `login-history` (`937` = `867` logins + `70` logouts), `data-changes` (`435` events), `failed-logins` (`33`), and detail `/view/71ebc05d-...` |
| Demo Activity (`/super-admin/activity-logs/demo-activity`) | `DemoScreens.jsx` (`DemoActivityPage`) | Browser local only | **API MISSING** | Explicit demo log component |
| Re-entry Approvals (`/super-admin/reentry`) | `DemoScreens.jsx` (`ReentryPage`) | None (`localStorage`) | **API MISSING** | Browser verified (`Mark Entry for September is closed in this demo. Server enforcement is not used.`) |
| Module Health (`/super-admin/module-health`) | `ModuleHealthPage.jsx`, `SuperAdminRoutes.jsx` | `/health`, `/admin/dashboard`, live loader | **LIVE** | Replaced `CriticalInventoryPage` pointer; browser verified `API /health probe: OK (200)` + live module metrics |
| Activity Approvals (`/super-admin/approvals*`) | `ApprovalsList.jsx`, `ViewApproval.jsx` | `/api/v1/activities*` (`activities`, 0 rows) | **LIVE** | Browser verified `Live Activity Approvals (PostgreSQL)` (`0` records matching DB) |
| Star Ratings (`/super-admin/star-ratings/*`) | `EnterpriseRecognitionPage.jsx` + `recognitionData.js` | `/api/v1/ops/som-config` (`ops_records`) + mock `CLASS_ASSIGNMENTS` / `awardsService` | **PARTIAL** | Browser verified `/star-ratings/star-of-month`: SOM persists via `opsApi`, but candidate rosters (`September 2025`, `Aarav Sharma`) & fallback `awardsService` are still static/mock |
| Task Management / Escalations / Calendar / Announcements / Chat / Notifications | Shared Common workspaces | `/tasks`, `/escalations`, `/calendar`, `/announcements`, `/communication`, `/notifications` | **LIVE** | All 6 verified in browser as `superadmin@qmis.edu` against PostgreSQL (`17` calendar events, `0` escalations, `0` tasks + live `Admin` assignees, `0` announcements, `0` chats, `0` notifications) |
| Shared Operations Routes (`/super-admin/stores-procurement`, `file-room`, `department-ticketing`, `activity-monitoring`, `lost-and-found`, `audit-observations`, `staff-relieving`, `reports-analytics`) | `EnterpriseOperationsRoutes.jsx` | Mixed (`ops/lost-found` live; others localStorage/mock) | **PARTIAL / API MISSING** | Verified `/stores-procurement` (`storesProcurementData.js` localStorage) and `/audit-observations` (`AUD-PA-2026-*` static/localStorage); non-academic ops backends audited in Batch 4 |

---

### Batch 2 — Admin (`admin` — `/admin/*`, 120 explicit routes + Enterprise/Task/Placement)

| Area | Status | Notes |
|---|---|---|
| Admin Dashboard (`/admin/dashboard`) | **NOT TESTED** | Wired to `/admin/dashboard` |
| Academic Setup (Academic Years, Classes, Sections, Class Details, Subjects, Curriculum, Assign Subject) | **NOT TESTED** | Uses `/api/v1/masters/*`; partially walked in Dec 2 UAT A1–A4 |
| Staff & Student Databases (`/admin/user-database/*`, `/admin/documents/*`) | **PARTIAL** | Student DB & `useEmployeeDirectory` live; `Admin/UserManagement/EmployeeDatabase/EmployeesList.jsx` & `ViewEmployee.jsx` need verification |
| Admin RBAC (`/admin/rbac/user-creation*`, `/admin/rbac/roles`) | **PARTIAL** | `UserCreationPage.jsx` & `CreateUserPage.jsx` appear wired to local `createdUsersData.js` instead of `adminUsersApi.js`; `RolesPage.jsx` is read-only |
| Admin Admissions / Enquiries / TC / Fee Clearance / Student Attendance / Employee Attendance / Timetables / Exams / Marks / Report Cards / Hostels | **NOT TESTED** | Verify all 120 Admin routes in Batch 2 |

---

### Batch 3 — Academic Roles & End-to-End Academic Lifecycle

| Role | Routes / Base | Initial Status | Prior Checkpoint / Open Items |
|---|---|---|---|
| **Front Office (`prm`)** | `/front-office/*` (67+ent+task) | **PARTIAL** | Dec 2 UAT passed Enquiries, Admission, Fee Gate, Student/Hostel Gate Passes (`HGP-0001..0004`); remaining FO modules (visitors, complaints, courier, call log, etc.) **NOT TESTED** |
| **Coordinator (`coordinator`)** | `/coordinator/*` (77+ent+task) | **PARTIAL** | Dec 3 UAT passed placement (`B1`), Grade 6 timetable `CTT005`, mark approval (`D2` partial); denied-batch freeze & non-academic/remaining 70+ routes **NOT TESTED** |
| **Principal (`principal`)** | `/principal/*` (69+ent+task) | **PARTIAL** | Dec 2–3 UAT passed placement, teacher allocation, timetable approval, marks approval, report card, leave approval, promotion; remaining routes **NOT TESTED** |
| **Director / MD (`director`, `managing_director`)** | `/director/*` (61+ent+task) | **PARTIAL** | Dec 3 UAT passed exam approval, marks publish, correction approval; `managing_director` DB user count = `0`, remaining routes **NOT TESTED** |
| **Teacher (`teacher`)** | `/teacher/*` (68+ent+task) | **PARTIAL** | Dec 2–3 UAT passed exam create, weightage lock (`409`), mark entry + correction, attendance FN/AN, casual leave; Home Fun, lesson plans, remaining routes **NOT TESTED** |
| **Student (`student`)** | `/student/*` (`StudentPortalRoutes`) | **PARTIAL** | Dec 3 UAT passed Grade 6 `ADM-0010` timetable (`C3`), exam (`C6`), report card (`D6`), attendance calendar (`E2` had `ADM-0002` login gap); hostel payment, bus tracking, other tabs **NOT TESTED** |
| **Parent (`parent`)** | `/parent/*` (`ParentRoutes` + portal) | **PARTIAL** | Dec 3 UAT passed children switch, timetable (`C3`), exam (`C6`), outing approvals (`F4`), fee view; Razorpay checkout **BLOCKED** (no key), `ADM-0002` login **API MISSING** |

---

### Batch 4 — Non-Academic Roles & External Integrations

| Role | Base Path / Route Count | Backend / DB Tables | Initial Status | Notes |
|---|---|---|---|---|
| **Account Head / Finance (`accounthead`, `finance_assistant`)** | `/account-head/*` (17+ent+task) | `/api/v1/finance/*` (`finance_records`, 9 rows) | **PARTIAL** | Registration fee waiver & fee split fixed Dec 2–3; accounting/wallets/transport-finance/reports/POS **NOT TESTED** |
| **HR (`hr`)** | `/hr/*` (44+ent+task) | `/api/v1/hr/*` (`hr_employees`: 123, `hr_records`: 3) | **PARTIAL** | Leave approval passed Dec 3; recruitment/onboarding/payroll/appraisals/exit/training need Batch 4 audit |
| **Librarian (`librarian`)** | `/librarian/*` (28+ent+task) | `/api/v1/library/*`, `/api/v1/ops/library-*` | **NOT TESTED** | Phase 2 accepted Nov 23; needs fresh Batch 4 re-verification |
| **Transport Manager (`transportmanager`)** | `/transport-manager/*` (36+ent+task) | `/api/v1/ops/transport-*`, `/protrack/*`, `/geo/*` | **NOT TESTED** | Phase 2 accepted Nov 23; needs fresh Batch 4 re-verification |
| **Driver (`driver`)** | `/driver/*` (42 routes) | `/api/v1/ops/transport-*`, `/protrack/*` | **NOT TESTED** | Phase 2 accepted Nov 23; needs fresh Batch 4 re-verification |
| **Hostel Warden (`hostelwarden`)** | `/hostel-warden/*` (in `App.jsx`) | `/api/v1/ops/hostel-*` | **PARTIAL** | Assignment saved Dec 2 (`F2`), central fee invoice & outing approval gap (`F3`, `F4`) |
| **Gate Keeper Manager (`gatekeepermanager`)** | `/gatekeeper-manager/*` (30+ent+task) | `/api/v1/ops/gate-*` | **NOT TESTED** | Audit all 30 routes in Batch 4 |
| **Gate Keeper (`gatekeeper`)** | `/gate-keeper/*` (31+ent+task) | `/api/v1/ops/gate-*` | **NOT TESTED** | Audit all 31 routes in Batch 4 |
| **Canteen Manager (`canteenmanager`)** | `/canteen-manager/*` (17+ent+task) | `/api/v1/ops/canteen-*`, `/announcements` | **PARTIAL** | Menu/inventory/requests/announcements wired; **Canteen Orders (`canteen-orders`) is `API MISSING`** |
| **Housekeeping Manager (`housekeepingmanager`)** | `/housekeeping-manager/*` (22+ent+task) | `/api/v1/ops/hk-*`, `/ops/lost-found` | **PARTIAL** | Registers & lost-found live Dec 1–3; remaining routes **NOT TESTED** |
| **Maintenance Manager (`maintenancemanager`)** | `/maintenance-manager/*` (22+ent+task) | `/api/v1/ops/maint-*` | **PARTIAL** | Spares/requests/purchase/requirements live; **Campus Work Orders & Generator Logs are `API MISSING`** |
| **IT Support Manager (`itsupportmanager`)** | `/it-support-manager/*` (18+ent+task) | Check `/ops/*` vs local | **NOT TESTED** | Full route & API audit in Batch 4 |
| **Stationery Store Manager (`stationerystoremanager`)** | `/stationery-store-manager/*` (23+ent+task) | `/api/v1/ops/inventory*`, `store-*` | **NOT TESTED** | Full route & API audit in Batch 4 |
| **Process Auditor (`processauditor`)** | `/process-auditor/*` (30+ent) | `/api/v1/campus-audit/*` (`audit_records`, `audit_review_decisions`) | **PARTIAL** | Draft/history/schedule/escalation/ATR accept-decline live; checklist file evidence & full 18/18 submit need Batch 4 check |
| **Quality Auditor (`qualityauditor`)** | `/quality-auditor/*` (30+ent) | `/api/v1/campus-audit/*` | **PARTIAL** | Same as Process Auditor |
| **Joint Director (`jointdirector`)** | `/joint-director/*` (22+ent+task) | `/ops/*`, `/approvals`, `/hr`, etc. | **NOT TESTED** | Audit all 22 routes + canteen/maint approvals in Batch 4 |
| **Joint Director Assistant (`jointdirectorassistant`)** | `/joint-director-assistant/*` (22+ent+task) | Same domain audit | **NOT TESTED** | Audit all 22 routes in Batch 4 |
| **Joint Director Audit (`jointdirectoraudit`)** | `/joint-director-audit/*` (38+ent+task) | `/api/v1/ops/audit-findings`, `/campus-audit` | **NOT TESTED** | Audit all 38 routes in Batch 4 |
| **PRO (`pro`)** | `/pro/*` (12+ent) | Check `/admissions`, `/announcements`, `/ops` | **NOT TESTED** | Audit all 12 routes in Batch 4 |
| **File Room (`fileroom`)** | `/file-room/*` (12+ent) | `fileRoomData.js` (likely local/API missing) | **NOT TESTED** | Audit all 12 routes in Batch 4 |
| **CCTV (`cctv` / `CctvRoomRoutes`)** | `/cctv/*` (15+ent) | Check APIs vs local | **NOT TESTED** | Notice pytest baseline already flags CCTV home path — investigate in Batch 4 |
| **Email & WhatsApp Integrations** | Backend `services/integrations/notify.py` | SMTP + AskEva HTTP API (`demo_outbox.jsonl` in `demo` mode) | **BLOCKED** (Demo Mode) | Code supports SMTP & AskEva WhatsApp; `INTEGRATIONS_MODE=demo` queues locally instead of sending real messages |
| **Razorpay Online Fee Checkout** | Parent/Student payment + `/webhooks` | `services/integrations/payments.py` | **BLOCKED** | `razorpay_key_id`/`razorpay_key_secret` empty in `.env` -> `NOT_CONFIGURED` |

---

## 3. Batch Progress Log

- **2026-12-03 (Initial Baseline & Batch 1 Kickoff):** Repository, routes, backend endpoints, and PostgreSQL state audited.
- **2026-12-03 (Batch 1 — Super Admin Completed):**
  - Connected `SuperAdmin` Student DB, Employee DB, Student Attendance, Activity Logs (all 6 tabs + detail view), Audit Reports (`overview` + subsections), Finance (`overview` + subsections + `liveDashboardLoader.js` `netAmount`/`feeAmount` `Fee Collection %` fix), Transport Overview, Module Health, Academic Calendar, Escalation Management, and `EnterpriseTaskWorkspace` directly to FastAPI + PostgreSQL.
  - ESLint (`0` errors on all modified files), `npm test` (`393` passed, `0` failed), `vite build` (passed), and targeted pytest suites (`77` passed earlier + `24` passed on task/escalation & superadmin checks) verified green.
  - Browser + reload + PostgreSQL verification completed for `superadmin@qmis.edu` across Dashboard (`17` students, `123` employees, `₹9,699` pending fees, `79.3%` collection), User Creation (`120` accounts + detail), Student DB + detail, Employee DB + detail, Student Attendance (`2` rows on `2026-12-02`), Attendance & Leave, Gate Pass, Transport Overview, Finance (`overview` + `fees`), Audit Reports (`overview` + `compliance`), Activity Logs (`login-history`, `data-changes`, `failed-logins`, `Inspect` detail), Module Health (`200`), Activity Approvals, Escalations, Academic Calendar (`17` events), Task Management (live `Admin` assignees), Announcements, Communication Inbox, Notifications, Star Ratings (`PARTIAL`), Audit Observations (`PARTIAL`), Stores & Procurement (`API MISSING` / local), and Re-entry Approvals (`API MISSING`). Moving to **Batch 2 (Admin)**.
