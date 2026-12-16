# Testing report

## Latest run (16 December 2026, WhatsApp / AskEva integration)

| Check | Result |
|---|---|
| Branch | `main` |
| Pytest | `python -m pytest tests/ -q` → **1160 passed, 0 failed, 5 skipped** (~13m) |
| New tests | `tests/test_askeva_whatsapp.py` → 9 passed (media header, URL button, named variables, gate pass variable counts, template send with header) |
| Live check | One real plain-text WhatsApp delivered via AskEva to the test phone; template sends not yet live-tested. One real email accepted by Gmail SMTP. |
| Razorpay (test mode, local) | Real test order created; signed `payment.captured` webhook → payment link PAID, instalment +₹400 once; repeat webhook skipped; wrong signature → 400. Temporary test, not added to the suite. |
| ProTrack365 | 3 accounts authorise; `/api/track` returned positions for 12 of 13 IMEIs (Route 11 IMEI not found). ERP proxy returned 12/12 for the loaded vehicles. |
| Notes | `test_results_phase3::test_configured_weightage_drives_the_weighted_final` failed once when run in isolation (also with changes stashed) but passed in the full run — order-dependent, to be looked at. |

## Prior run (15 December 2026, Phase 3 stability)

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
