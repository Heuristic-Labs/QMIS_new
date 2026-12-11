# Testing report

## Latest run (10 December 2026, FO3 Student Gate Pass)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_front_office_api.py::test_admin_can_create_and_list_student_gate_pass tests/test_gate_pass_approvals.py::test_student_gate_pass_defaults_pending_and_principal_decision_sets_final_status tests/test_frontend_fixes_static.py::test_fo_student_gate_pass_uses_front_office_student_gate_passes_api -q` from `backend` |
| Result | **3 passed, 0 failed** |
| Smoke | Admin `POST /api/v1/front-office/student-gate-passes` → `201 SGP-0001`; list includes created row |
| Coverage | FO student gate pass create/list, principal decision status, static FE API wiring guard |
| Not rerun | Full `tests/` suite |

## Prior run (10 December 2026, FO2 Material Gate Pass)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_front_office_api.py::test_admin_can_create_and_list_material_gate_pass tests/test_front_office_api.py::test_admin_can_create_and_list_goods_received_pass -q` from `backend` |
| Result | **2 passed, 0 failed** |
| Smoke | Admin `POST /api/v1/front-office/material-gate-passes` → `201 MGP-0001` |
| Coverage | FO MGP + GRP live create/list |
| Not rerun | Full `tests/` suite |

## Prior run (10 December 2026, FO1 Goods Received Pass)

| Check | Result |
|---|---|
| Command | GRP-focused FO pytest |
| Result | **2 passed, 0 failed** |
| Smoke | Admin create → `GRP-0001` |
