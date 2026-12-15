# eSSL Biometric Integration — Status Report

**Date:** 2026-12-15  
**Scope:** ERP-side ADMS receiver + dashboard summaries. Live device connectivity = **pending** until agent/ADMS is approved.

## 1. Existing functionality discovered

| Area | Status |
|------|--------|
| Framework | FastAPI (`backend/app/main.py`) |
| ADMS routes | `GET/POST /iclock/cdata`, `GET /iclock/getrequest` |
| Ingest service | `backend/app/services/essl_adms.py` |
| Admin APIs | `/api/v1/essl/status`, `/devices`, `/mappings`, `/mappings/report`, `/mappings/import-csv`, `/dashboard-summary`, `/import-csv` |
| Dashboard panel | `BiometricDashboardPanel` on Admin / HR / Director / Teacher dashboards |
| Mapping UI | `/admin/biometric-mapping`, `/hr/biometric-mapping`, `/director/biometric-mapping` |
| Attendance conversion | `attendance_sync.py` → student_attendance / HR attendance (manual trigger or auto-sync) — **unchanged policy** |
| Punch storage | Ops collections `biometric-raw`, `biometric-attendance` (no new Alembic migration) |
| Local runtime | `ENVIRONMENT=development`, SQLite `./qmis_erp_local.db`, `ESSL_ADMS_ENABLED=true` |
| Known devices | 13 BJ2C serials (Staff pilot `BJ2C225060891`); C3-200B excluded |
| Seed PIN names | 10 staff PINs from ask sheet (ERP codes mostly empty) |

## 2. Files modified / added

- `backend/app/services/essl_adms.py` — duplicates, raw payload, pending mapping, validation
- `backend/app/api/v1/endpoints/iclock.py` — `pushver` accepted
- `backend/app/api/v1/endpoints/essl.py` — mapping report + ERP validation
- `backend/tests/test_essl_adms.py` — duplicate / finalized / mapping tests
- `backend/scripts/simulate_essl_device.py` — **new** ADMS simulator
- `docs/ESSL_INTEGRATION_STATUS.md` — this report

## 3. Database changes

**None required.** Continues using existing `ops_records` JSON collections.

## 4. API endpoints verified

- `GET /iclock/cdata?SN=…&options=all&pushver=2.4.1` → `GET OPTION FROM: …`
- `POST /iclock/cdata?SN=…&table=ATTLOG` → `OK: N`
- `GET /iclock/getrequest?SN=…` → `OK`
- `GET /api/v1/essl/status`
- `GET /api/v1/essl/dashboard-summary?audience=admin|hr|director|teacher`
- `POST /api/v1/essl/mappings/import-csv`

### ADMS environment (keep production off until approved)

```
RFID_IMPORT_ENABLED=false
ESSL_ADMS_ENABLED=false
ESSL_COMM_KEY=
ESSL_ALLOWED_SERIALS=
ESSL_FN_CUTOFF=12:00
ESSL_AGENT_TOKEN=   # preferred live path with tools/essl-sync-agent
ATTENDANCE_AUTO_SYNC_ENABLED=false
```

Never mark a device online solely because historical punches exist. Dashboard connectivity uses agent heartbeats (`agent_recent`) vs stored-only.

## 5. Tests

- Pytest: `tests/test_essl_adms.py` (in-memory SQLite)
- Simulator: `python scripts/simulate_essl_device.py` against running API

Simulated punches ≠ real device punches.

## 6. Mapping completion

- Seed PINs present; ERP codes mostly empty → punches stay `mappingStatus=pending`
- Mapping save validates employee/student codes exist unless `?validateErp=false`
- Key: `Device SN + PIN` preferred, PIN-only fallback

## 7. Remaining blockers (live)

1. Do **not** re-point machines until approved (protects eTimeTrackLite `192.168.1.235:99` + SMS)
2. School must supply PIN → EMP-/ADM- mapping for ~1,641 users
3. Real HTTPS/LAN path from devices to ERP for Option B later
4. Zero **real** device punches until a machine posts ATTLOG

## 8. Future live sync recommendation

| Option | Risk to SMS / eTTL | Recommendation |
|--------|--------------------|----------------|
| **A — Read-only sync from eTimeTrackLite DB** | Lowest | **Preferred** until SMS rebuilt in QMIS |
| **B — ADMS relay** | Medium (extra hop) | Use if DB access denied but dual delivery required |
| Direct re-point all devices to QMIS | **High** (breaks SMS) | Only after SMS cutover plan |

## 9. Connect real machines later (when approved)

1. Keep eTTL running.
2. Prefer Option A (read-only DB) or a relay — not blind re-point.
3. If pilot re-point allowed: Staff SN `BJ2C225060891` → `http://192.168.1.41:8000` path `/iclock`.
4. Confirm first real punch in `/api/v1/essl/status` (`rawPunches` increases) and Biometric UI.
5. Never point C3-200B (`192.168.1.98`) at attendance ADMS.
