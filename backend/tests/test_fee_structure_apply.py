"""Unit tests for academic fee structure apply (enrollment ledger)."""

from app.services.fee_structure_apply import (
    apply_fee_structures_to_students,
    ensure_default_tuition_structures,
    summarize_student_installments,
)


def test_ensure_default_creates_grade_structure():
    structures, categories = ensure_default_tuition_structures(
        students=[{"id": "S1", "className": "Grade 6", "academicYear": "2026-2027"}],
        fee_structures=[],
        fee_categories=[],
    )
    assert any(c["id"] == "CAT-TUITION" for c in categories)
    assert len(structures) == 1
    assert structures[0]["className"] == "Grade 6"
    assert structures[0]["amount"] == 36000


def test_apply_creates_term_installments():
    structures, _ = ensure_default_tuition_structures(
        students=[{"id": "S1", "className": "Grade 6", "academicYear": "2026-2027"}],
        fee_structures=[],
        fee_categories=[],
    )
    result = apply_fee_structures_to_students(
        students=[{"id": "S1", "className": "Grade 6", "academicYear": "2026-2027"}],
        fee_structures=structures,
        existing_installments=[],
        student_ids={"S1"},
    )
    assert result["generatedCount"] == 3
    assert result["studentsMatched"] == 1
    summary = summarize_student_installments(result["installments"])
    assert summary["feeTotal"] == 36000
    assert summary["feeOutstanding"] == 36000
    assert summary["feeStatus"] == "Pending"


def test_apply_keeps_paid_rows():
    structures = [
        {
            "id": "FS-G6",
            "academicYear": "2026-2027",
            "className": "Grade 6",
            "feeCategoryId": "CAT-TUITION",
            "feeHead": "Tuition Fee",
            "frequency": "ONE_TIME",
            "amount": 1000,
            "status": "ACTIVE",
        }
    ]
    existing = [
        {
            "id": "INS-OLD",
            "studentId": "S1",
            "academicYear": "2026-2027",
            "feeStructureId": "FS-G6",
            "feeCategoryId": "CAT-TUITION",
            "feeHead": "Tuition Fee",
            "scheduleIndex": 0,
            "dueDate": "2026-06-10",
            "feeAmount": 1000,
            "netAmount": 1000,
            "paidAmount": 1000,
            "balanceAmount": 0,
            "status": "PAID",
        }
    ]
    result = apply_fee_structures_to_students(
        students=[{"id": "S1", "className": "Grade 6", "academicYear": "2026-2027"}],
        fee_structures=structures,
        existing_installments=existing,
        student_ids={"S1"},
    )
    assert result["generatedCount"] == 0
    assert any(row["id"] == "INS-OLD" for row in result["installments"])


def test_one_book_fee_per_term_when_all_classes_and_grade_both_exist():
    from app.services.fee_structure_apply import dedupe_unpaid_installments

    structures = [
        {
            "id": "FS-ALL-BOOKS",
            "academicYear": "2026-2027",
            "className": "All Classes",
            "feeCategoryId": "CAT-BOOKS",
            "feeHead": "Books Fee",
            "frequency": "TERM_WISE",
            "amount": 9000,
            "status": "ACTIVE",
        },
        {
            "id": "FS-G6-BOOKS",
            "academicYear": "2026-2027",
            "className": "Grade 6",
            "feeCategoryId": "CAT-BOOKS",
            "feeHead": "Books Fee",
            "frequency": "TERM_WISE",
            "amount": 10000,
            "status": "ACTIVE",
        },
    ]
    result = apply_fee_structures_to_students(
        students=[{"id": "S1", "className": "Grade 6", "academicYear": "2026-2027"}],
        fee_structures=structures,
        existing_installments=[],
        student_ids={"S1"},
    )
    books = [row for row in result["installments"] if row.get("feeCategoryId") == "CAT-BOOKS"]
    assert len(books) == 3
    assert all(row["feeStructureId"] == "FS-G6-BOOKS" for row in books)
    assert sum(row["feeAmount"] for row in books) == 10000

    # Also collapse legacy duplicates already on the ledger.
    duped = books + [
        {**books[0], "id": "INS-CLONE-0", "feeStructureId": "FS-ALL-BOOKS"},
        {**books[1], "id": "INS-CLONE-1", "feeStructureId": "FS-ALL-BOOKS"},
        {**books[2], "id": "INS-CLONE-2", "feeStructureId": "FS-ALL-BOOKS"},
    ]
    cleaned = dedupe_unpaid_installments(duped)
    assert len([row for row in cleaned if row.get("feeCategoryId") == "CAT-BOOKS"]) == 3
