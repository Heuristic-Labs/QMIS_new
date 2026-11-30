"""Pre-primary class names from the client list must not be rewritten as Grade N."""

from app.services.placement import canonical_class_name, parse_grade, school_grade


def test_numbered_grades_stay_grades():
    assert parse_grade("Grade 1") == 1
    assert parse_grade("10") == 10
    assert canonical_class_name("V") == "Grade 5"


def test_pre_primary_names_are_not_grades():
    for name in ("Playhome", "PKG", "KG 1", "KG 2", "LKG", "UKG"):
        assert parse_grade(name) is None, name
        assert school_grade(name) == 0, name
        assert canonical_class_name(name) == name
