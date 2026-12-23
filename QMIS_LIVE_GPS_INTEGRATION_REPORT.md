# QMIS Live GPS Integration Report

**Date:** 23 December 2026  
**Scope:** Complete authorized ProTrack GPS for all 13 school buses using the three client Open API accounts.  
**Deployment:** Not deployed. Live AWS still serves the previous Track Bus bundles. `GET /api/v1/protrack/fleet` on AWS returned 404. Release preparation is complete; deploy still needs separate approval.

This report does not include vendor passwords, access tokens, or AWS secrets.

---

## 1. Existing GPS architecture

The backend already had a ProTrack365 Open API proxy. This pass reused it.

| Item | Current implementation |
|---|---|
| Vendor docs | `https://www.protrack365.com/api.jsp` |
| Vendor base URL | `https://api.protrack365.com` |
| Auth | `GET /api/authorization` with `md5(md5(password)+time)` |
| Token lifetime | 2 hours. A new token immediately invalidates the previous token for that account |
| Token cache | Independent cache keyed by account name |
| Device list | `GET /api/device/list` |
| Track | `GET /api/track?imeis=` max 100 IMEIs |
| Settings | `PROTRACK_ADMIN_*`, `PROTRACK_PARENT_*`, `PROTRACK_SECONDARY_*` |
| Authorized UI APIs | `/fleet`, `/vehicles/{id}`, `/my-bus`, `/driver` |
| Maps | Shared `useProtrackLive` hook, 20-second polling, Leaflet `LiveBusMap` |

Official error codes now handled:

- Token refresh: `10010`, `10011`, `10012`, plus older `1002`/`1003`/`1008`
- IMEI not authorized: `10013` and permission `10007`
- Rate limit: `10009`

Alembic revision **0033** is temporary credential expiry. It is unrelated to GPS. No GPS schema migration was required.

---

## 2. Three-account configuration

Local ignored backend env already contains all three client account names. Passwords are set and were not printed.

| Role | Variable pair | Account | Auth result | Devices listed | QMIS school IMEIs |
|---|---|---|---|---|---|
| Admin / primary | `PROTRACK_ADMIN_ACCOUNT` / `PROTRACK_ADMIN_PASSWORD` | QMISAPI | OK | 13 | 12 |
| Parent | `PROTRACK_PARENT_ACCOUNT` / `PROTRACK_PARENT_PASSWORD` | RAMCOAPI | OK | 25 | 0 |
| Secondary | `PROTRACK_SECONDARY_ACCOUNT` / `PROTRACK_SECONDARY_PASSWORD` | NMINFOTECHAPI | OK | 1 | 1 |

Combined unique vendor devices: **38**.

QMISAPI holds 12 of the 13 school buses. NMINFOTECHAPI also lists Route 1 IMEI `355710090439063`. That duplicate is recorded. Tracking prefers QMISAPI, the first configured account. RAMCOAPI authenticated and listed 25 devices, none of which are the 13 school-bus IMEIs. The account remains configured because the client provided it.

Unrelated vendor devices were counted only. Their names, SIMs, and positions are not reported here.

---

## 3. Vehicle-to-account reconciliation

Client mapping was used as the source of truth. Existing ERP plates and IMEIs for Routes 1–10, 12, and 13 were left unchanged. Route 11 was added locally with the client-provided plate `TN58BL4028`. Production records were not modified.

Live vendor check: 23 December 2026, read-only.

| Route | Vehicle | IMEI | Vendor account | Device found | Position available | Last GPS update (IST) | Status |
|---|---|---|---|---|---|---|---|
| 1 | TN58BB3769 | 355710090439063 | QMISAPI, NMINFOTECHAPI | Yes | Yes | 23 Dec 2026, 08:43:09 | Duplicate IMEI; mapped |
| 2 | TN58BK3276 | 355710090241659 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:44:36 | Live at TM browser check |
| 3 | TN58BK3209 | 355710090480810 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:44:29 | Live at TM browser check |
| 4 | TN58BK4225 | 355710090504106 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:44:30 | Live at TM browser check |
| 5 | TN58BK4245 | 355710090459319 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:00:13 | Stale at TM browser check |
| 6 | TN58AE4654 | 355710090054235 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:43:47 | Live at TM browser check |
| 7 | TN58AL8503 | 355710090039731 | QMISAPI | Yes | Yes | 18 Dec 2026, 16:08:15 | Stale / datastatus 4 |
| 8 | TN58AR4456 | 355710090482493 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:28:58 | Stale at TM browser check |
| 9 | TN58AE4730 | 355710090482956 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:44:34 | Live at TM browser check |
| 10 | TN58AE4642 | 355710090504122 | QMISAPI | Yes | Yes | 23 Dec 2026, 12:44:40 | Live at TM browser check |
| 11 | TN58BL4028 | 355710090438966 | None | **No** | **No** | None | Vendor unavailable |
| 12 | TN58AL8510 | 355710090498671 | QMISAPI | Yes | Yes | 23 Dec 2026, 10:46:20 | Stale at TM browser check |
| 13 | TN58AD3578 | 355710090487369 | QMISAPI | Yes | Yes | 16 Dec 2026, 11:04:54 | Stale / datastatus 4 |

**Verified QMIS buses: 12 of 13.**

Vendor device names match the school routes for the 12 found buses. Some vendor plate fields differ from the ERP plate, for example Route 4 `TN58AH3920` and Route 10 `TN58AA2340`. Mapping stayed on IMEI plus the client ERP plate. Those vendor plate strings were not written over genuine ERP mappings.

Vendor device `Route No 11_TN58AL8510` is IMEI `355710090498671`. That is the client Route 12 bus. It was **not** assigned to Route 11.

---

## 4. Route 11 verification

Client-provided device:

- Route: 11
- Vehicle: `TN58BL4028`
- IMEI: `355710090438966`

Search result on 23 December 2026:

| Account | Listed on device list | Track response |
|---|---|---|
| QMISAPI | No | `can't access to 355710090438966` |
| RAMCOAPI | No | `can't access to 355710090438966` |
| NMINFOTECHAPI | No | `can't access to 355710090438966` |

The backend maps that vendor text to an unauthorized/unavailable IMEI. Local ERP now has `VEH-ROUTE11` / `RT-ROUTE11` with plate `TN58BL4028`. Transport Manager Route Data showed **VENDOR UNAVAILABLE**, no coordinates, and the notice that another bus is not substituted.

Route 11 remains unavailable until the vendor adds IMEI `355710090438966` to one of the three accounts.

---

## 5. Fresh versus stale GPS

Stale means the last GPS timestamp is older than 300 seconds.

At the Transport Manager browser check around 12:44 PM IST:

- Live with current vendor speed: Routes 2, 3, 4, 6, 9, 10
- Stale last-known position kept: Routes 1, 5, 7, 8, 12, 13
- Unavailable: Route 11

Example live Track Bus for Route 2: vehicle `TN58BK3276`, vendor account `qmisapi`, speed `50 km/h`, last update `12/23/2026, 12:44:56 PM`, Moving, **ETA unavailable**.

Positions and speeds came from ProTrack. ETA was not fabricated. Vehicle movement was not simulated between polls.

---

## 6. Frontend tracking results

Existing pages were reused.

| Portal | Result |
|---|---|
| Transport Manager Route Data | 13 route cards. Live/stale/unavailable badges. Actual coordinates, speed, and timestamps. No demo notice |
| Transport Manager Track Bus | Route 2 showed live vendor GPS. Route 11 showed vendor unavailable and no marker coordinates |
| Driver duty GPS | Seed driver has no assigned vehicle. Screen showed **No assigned vehicle GPS**. Phone location was not requested |
| Parent Track Bus | Seed parent has no linked child. Portal stayed on Select Child. No sample map |
| Student Track Bus | Seed student login has no linked profile. No sample map |

The local clone has one enrolled student (`ADM-0001`) and **zero** transport assignments. No demo assignment was created. Parent/Student assigned-bus live tracking therefore could not be shown against a real allocation on this clone. Playwright covered those screens with mocked authorized payloads.

Polling remains 20 seconds, with overlap protection, backoff, and stop-on-unmount.

---

## 7. Authorization results

| Check | Result |
|---|---|
| Unauthenticated `/protrack/status` | 401 locally and on live AWS |
| Teacher `/protrack/fleet` | 403 |
| Parent `/protrack/devices` | 403 |
| Parent `/protrack/track` for another bus IMEI | 403 |
| Parent/student/driver payloads | IMEI omitted |
| Route 11 | No substitute coordinates |

---

## 8. Production environment requirements

Required backend variables, placeholders only:

```
PROTRACK_ADMIN_ACCOUNT=QMISAPI
PROTRACK_ADMIN_PASSWORD=<ECS secret / task-definition secret>
PROTRACK_PARENT_ACCOUNT=RAMCOAPI
PROTRACK_PARENT_PASSWORD=<ECS secret / task-definition secret>
PROTRACK_SECONDARY_ACCOUNT=NMINFOTECHAPI
PROTRACK_SECONDARY_PASSWORD=<ECS secret / task-definition secret>
ESSL_ADMS_ENABLED=false
```

Do not put these values in frontend `VITE_*` variables. Local ignored backend env files already have the three account names and passwords set. Production ECS values were not printed.

This operator account can list RDS metadata and CloudWatch log-group names. It cannot describe ECS services, task definitions, or Secrets Manager. DevOps must confirm on the approved ECS path that `qmis-backend` already has, or will receive, the six `PROTRACK_*` keys and that `ESSL_ADMS_ENABLED=false`.

---

## 9. Live database compatibility (read-only, 23 December 2026)

A read-only SSM tunnel query of production `qmis_erp` found:

| Check | Result |
|---|---|
| Session | `transaction_read_only = on` |
| Alembic revision | `0033_temp_credential_expiry` |
| `users.temp_password_expires_at` | Present, nullable |
| GPS schema change | None required |
| Apply `0033` before GPS deploy | Not required. Already applied |

Earlier notes that production was still on `0032` are out of date. The current main-branch backend reads `users.temp_password_expires_at`. That column is already on the live database, so deploying this GPS backend does not need a new migration.

The backend GitHub workflow updates the ECS image only. It does not run Alembic.

Production transport records are incomplete for a 13-bus fleet:

| Record | Live count / mapping |
|---|---|
| Vehicles | 3. One school bus: Route 1 `TN58BB3769` with the Route 1 IMEI. Two other vehicles are not the 13-bus client list |
| Routes | 2. One is Route 1 linked to `TN58BB3769` |
| Student transport assignments | 2. One is linked to Route 1 / `TN58BB3769`. One has no route |
| Drivers | 1 driver record, plate not in the 13-bus list |
| Duties | 2. One duty is Route 1 / `TN58BB3769` and has an IMEI |
| Route 11 `VEH-ROUTE11` / `TN58BL4028` | Not present |

`python -m scripts.load_transport_gps_fleet` matches `VEH-ROUTE<n>` / `RT-ROUTE<n>`. Live Route 1 currently uses different public ids. A later approved apply must reconcile those ids so Route 1 is not duplicated. That loader was not run against production.

---

## 10. Backup, deploy, and rollback plan (not executed)

1. Take a fresh production `pg_dump -Fc` through the approved tunnel. Verify TOC and, if possible, a disposable restore. Keep the dump outside git.
2. Record the currently running backend and frontend ECS task-definition revisions and image tags.
3. Confirm the six `PROTRACK_*` secrets and `ESSL_ADMS_ENABLED=false` on `qmis-backend`. Do not change biometric settings.
4. After separate approval, load or reconcile the 13-bus plate/IMEI records. Do not invent a substitute for Route 11.
5. Push the backend mirror only after approval. The existing workflow builds, pushes ECR, and updates `qmis-backend`. Do not apply a GPS migration.
6. Verify `/health`, then authorized `/api/v1/protrack/fleet`, `/my-bus`, and `/driver`. Confirm the backend returns genuine ProTrack positions.
7. Push the frontend mirror only after the backend GPS APIs respond. Confirm released bundles no longer contain demo Track Bus strings.
8. Verify Transport Manager, Parent, Student, and Driver against authorized allocations. Route 11 must show vendor unavailable.
9. Watch ECS service health and `/ecs/qmis-backend` plus `/ecs/qmis-frontend`.

Rollback:

- Re-deploy the recorded previous backend and frontend task-definition revisions / image tags.
- GPS needs no schema downgrade.
- If an approved fleet-loader write must be undone, restore only the changed `ops_records` transport rows from the pre-deploy dump, or restore the dump under a separate recovery approval.
- Keep `ESSL_ADMS_ENABLED=false` during rollback.

This session did not modify AWS resources, production secrets, or production records. Deploy mirrors were not pushed.

---

## 11. Linux container builds

Mirror Dockerfiles and GitHub workflows are present and were preserved. This Windows machine has no Docker, no WSL, and `HypervisorPlatform` disabled, so a local Linux `docker build` could not run. Enabling that platform needs administrator approval and likely a reboot. Container build proof remains with DevOps on the existing Ubuntu GitHub workflows after an approved mirror push, or on another Linux builder that does not deploy.

---

## 12. Automated tests

| Suite | Result |
|---|---|
| Full backend pytest | **1208 passed**, 6 skipped |
| Multi-account auth / token cache / duplicate IMEI / 13 mappings | Covered by GPS pytest |
| GPS Playwright | Previously **6 passed** |
| Frontend production build | Passed. Built assets contain `/protrack/fleet`, `/my-bus`, `/driver`, and `ETA unavailable`. Demo Track Bus strings are absent |
| Live vendor pilot | Separate from mocked tests. 12/13 positions returned locally |

Mocked GPS tests are not live-tracking proof.

---

## 13. Remaining deployment blockers

- Live AWS frontend is still the previous Track Bus build.
- Live AWS `/api/v1/protrack/fleet`, `/my-bus`, and `/driver` returned 404.
- Production transport master data currently covers Route 1 of the 13 school buses. Routes 2–13 and Route 11 still need an approved fleet-record load/reconcile.
- Route 11 IMEI `355710090438966` is still missing from QMISAPI, RAMCOAPI, and NMINFOTECHAPI.
- Parent, Student, and Driver live GPS can be verified only for genuine allocations that already exist. Live currently has one Route 1 student assignment.
- Production ECS secret names/values were not readable with the current operator account.
- Local Linux container builds could not run on this machine.
- Target **13/13** is not met until the vendor authorizes Route 11.
- Live GPS is not complete until the deployed ERP shows genuine GPS positions.

---

