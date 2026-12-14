# Testing report

## Latest run (11 December 2026, Academic gap pass)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_academics_collections.py tests/test_academic_access_phase3a.py -q` from `backend` |
| Result | **35 passed, 0 failed** |
| Coverage | Academics collections + academic access phase 3a |
| Notes | Lesson-plan auth names + SOM await are FE-only |

## Prior run (11 December 2026, Finance Apply HR concessions)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_finance_actions.py::test_hr_concession_and_payroll_voucher -q` |
| Result | **1 passed** (includes revoke/renew update-concession) |
