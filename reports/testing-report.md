# Testing report

## Latest run (10 December 2026, Director TT approve + Exam Hall Duty)

| Check | Result |
|---|---|
| Command | `python -m pytest tests/test_exam_hall_duty_and_director_timetable.py -q --tb=line` from `backend` |
| Result | **2 passed, 0 failed** |
| Live verify | `:8000` — Director PUT class-timetable → `Approved`; `GET/PUT /api/v1/academics/exam-hall-duties` works; teacher PUT → 403 |
| Coverage | Director timetable approval API + FE flag; exam-hall-duties collection writers/scoping; Coordinator post / Teacher read-only |
| Not rerun | Full `tests/` suite |

## Prior run (10 December 2026, academic Stages 1–13)

| Check | Result |
|---|---|
| Command | `python scripts/live_academic_uat.py` from `backend` (live API) |
| Result | **64 passed, 3 failed** (before Director/EHD fix); focused academic pytest **48 passed** |
| Failures at that time | Director TT approve; Exam Hall Duty missing; SOM UAT field name |
