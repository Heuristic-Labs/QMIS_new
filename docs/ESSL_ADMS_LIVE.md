# eSSL biometric — live path (QMIS)

## What is live in the API

| Path | Purpose |
|------|---------|
| `GET /iclock/cdata?SN=…&options=all` | Device handshake / options |
| `POST /iclock/cdata?SN=…&table=ATTLOG` | Punch ingest (ATTLOG tab-separated body) |
| `GET /iclock/getrequest?SN=…` | No-op command poll (`OK`) |
| `GET /api/v1/essl/status` | Enablement + device list + mapping counts |
| `PUT /api/v1/essl/mappings` | Device User ID → EMP-/ADM- codes |
| `POST /api/v1/essl/import-csv` | Option A: eTimeTrackLite export upload |
| `POST /api/v1/attendance/sync` | Convert stored punches → student/HR attendance |

Known serials (Staff pilot `BJ2C225060891`) are seeded from the school ask sheet.

## Turn on

In backend `.env`:

```
ESSL_ADMS_ENABLED=true
# optional: RFID_IMPORT_ENABLED=true  (also enables ADMS)
ATTENDANCE_AUTO_SYNC_ENABLED=true
ATTENDANCE_AUTO_SYNC_INTERVAL_MINUTES=15
```

Point **one pilot machine** (Staff) Cloud/ADMS server URL to:

`http(s)://<erp-host>/iclock`

(Do **not** point all gates until school chooses Option A/B/C — Option B stops eTimeTrackLite/SMS punches.)

## Still needed from school

1. One Decision (A keep eTTL / B re-point / C relay)
2. ERP codes on Name List (or full user Excel)
3. 2 student In+Out sample punches
4. Public HTTPS URL reachable from devices (port 443)
5. Cut-off times + pilot class confirmation
