# Testing report

## Latest run (18 December 2026 — Playwright fix + npm progress)

| Check | Result |
|---|---|
| Playwright E2E (fresh disposable clone) | **55 passed / 0 failed** (~4.6m) |
| Parent empty-state | `/parent/select-child` + `parent-no-children` (no fabricated child) |
| Backend pytest | **1195 passed**, 6 skipped (earlier Phase E) |
| Frontend Vite build | **PASS** (Phase E) |
| Frontend `npm test` | **356 passed / 24 failed** (was 338/34) |
| Seed restart | **PASS** (Phase E) |
| Notes | Remaining npm failures are mostly outdated offline mock/seed expectations after demo purge. `ESSL_ADMS_ENABLED=false`. No 0033 / ECS deploy. |
