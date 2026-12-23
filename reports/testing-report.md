# Testing report

## Latest run (23 December 2026 — GPS production deployment preparation)

| Check | Result |
|---|---|
| Full backend pytest | **1208 passed**, 6 skipped, 1 warning (~11.9 min) |
| GPS pytest (`test_protrack_gps.py`, `test_protrack_accounts.py`, production-readiness static) | **16 passed** |
| Frontend GPS source tests | **2 passed** |
| Frontend production build | Passed. Built assets contain `/protrack/fleet`, `/protrack/my-bus`, `/protrack/driver`, `ETA unavailable`, and `VENDOR UNAVAILABLE`. Demo strings `DEMO ROUTE`, `NOT LIVE GPS`, and `Palanganatham` are absent |
| Live production Alembic (read-only) | `0033_temp_credential_expiry`. `users.temp_password_expires_at` present. GPS needs no migration |
| Live AWS `/health` | 200 |
| Live `/api/v1/protrack/fleet`, `/my-bus`, `/driver` | 404 — authorized GPS APIs are not deployed |
| Linux container build | Not run. Docker, WSL, and Hypervisor Platform are unavailable on this machine |
| Notes | Mocked and local tests are not live-tracking proof. Production was not deployed. Mirrors were not pushed. Production records, secrets, and biometric settings were not changed. `ESSL_ADMS_ENABLED` remains false. |
