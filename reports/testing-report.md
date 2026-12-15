# Testing report

## Latest run (15 December 2026, FE/BE deploy mirrors)

| Check | Result |
|---|---|
| Backend mirror | `python -m pytest tests/test_essl_dashboard_summary.py -q` → **7 passed** |
| Frontend mirror | `npm run build` → **pass** (after restoring mark-entry exports) |
| Notes | Mirrors only; monorepo remains SoT; ADMS still off |

## Prior run (15 December 2026, Biometric dashboard integration)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_essl_dashboard_summary.py tests/test_essl_adms.py tests/test_frontend_fixes_static.py::test_biometric_saves_never_write_an_empty_list_before_loading -q` from `backend` |
| Result | **16 passed, 0 failed** |
| Coverage | Dashboard summary audiences, unique-vs-raw counts, duplicate raw punches, mapping CSV import, ADMS ingest, biometric.js empty-seed guard |
| Notes | Synthetic ADMS only — production `ESSL_ADMS_ENABLED` remains false by default |

## Prior run (11 December 2026, Academic gap pass)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_academics_collections.py tests/test_academic_access_phase3a.py -q` from `backend` |
| Result | **35 passed, 0 failed** |
| Coverage | Academics collections + academic access phase 3a |
| Notes | Lesson-plan auth names + SOM await are FE-only |
