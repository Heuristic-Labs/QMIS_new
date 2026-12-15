# Testing report

## Latest run (15 December 2026, Phase 3 stability)

| Check | Result |
|---|---|
| Branch | `phase3-stability-readiness` |
| Pytest | `python -m pytest tests/ -q --tb=no` → **1123 passed, 0 failed, 39 skipped, 0 errors** (~9.5m) |
| Playwright | `npx playwright test` → **50 passed, 0 failed** (~2.4m) |
| Frontend build | `npm run build` → **pass** |
| ESLint `src/**` | **514 errors, 35 warnings** (critical undef/dupe = 0); repo-wide lint still noisy from `tests/e2e/**` |
| Notes | Prior 62 fails + 6 errors cleared. Staff Excel reconciliation skips without redacted workbook. ADMS false. See `QMIS_ERP_PHASE3_STABILITY_REPORT.md`. |

## Prior run (15 December 2026, E2E Phase 2)

| Check | Result |
|---|---|
| Playwright | **47 passed** |
| Full pytest | **1057 passed, 62 failed, 38 skipped, 6 errors** |
| Frontend build | pass |
| Notes | Phase 2 workflows only; pytest debt deferred to Phase 3 |

## Prior run (15 December 2026, live E2E browser/Playwright)

| Check | Result |
|---|---|
| Command | `npm run test:e2e` |
| Result | **23 passed, 0 failed** |
