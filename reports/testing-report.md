# Testing report

## Latest run (30 December 2026 — HR/Admin biometric mapping UI)

| Check | Result |
|---|---|
| Targeted eSSL pytest | **48 passed**, 0 failed |
| Production frontend build | **passed** (`npm run build`) |
| Coverage notes | Mapping queue, punch listing, PIN map, reconcile, permission denials, seed-name removal, and ADMS-off checks. Convert punches was not run. |

## Earlier run (30 December 2026 — HR Open punches and Mapping queue)

| Check | Result |
|---|---|
| Targeted eSSL pytest | **29 passed**, 0 failed |
| Live HR Open punches | Link opens `/hr/attendance/biometric`. Today's mapped and unmapped rows load |
| Live HR Mapping queue | Link opens `/hr/biometric-mapping`. Counts load: 52 total, 44 with ERP code, 740 pending pins |
| Coverage notes | Browser check only. Frontend gaps remain: punch table has no PIN/serial/EMP columns; mapping page hides saved ERP mappings; missing-ERP names still use old seed values; unmapped queue shows 100 of 740 rows |

## Earlier run (29 December 2026 — full backend suite)

| Check | Result |
|---|---|
| Full backend pytest | **1258 passed**, 6 skipped, 1 warning |
| Coverage notes | Full `python -m pytest tests/ -q` finished in 12m 33s. No failures. Live staff mapping and convert-to-attendance were checked separately on the HR site. |
