"""Helpers for Queen Mira staff Excel → hrSeed reconciliation.

The original school Excel workbook is not committed. Scripts and tests that need
live Excel counts must place a redacted copy at XLSX (or set QMIS_STAFF_XLSX).
"""

from __future__ import annotations

import os
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
_DEFAULT_XLSX = REPO_ROOT / "local" / "staff" / "queen-mira-staff-roster.xlsx"
XLSX = Path(os.environ.get("QMIS_STAFF_XLSX") or _DEFAULT_XLSX)

_ROLE_BY_KEYWORD = [
    (re.compile(r"\bpro\b|public relation|liaison", re.I), "pro"),
    (re.compile(r"transport|fleet|driver", re.I), "transportmanager"),
    (re.compile(r"cctv|camera", re.I), "cctv"),
    (re.compile(r"file\s*room|fileroom|records", re.I), "fileroom"),
    (re.compile(r"account|finance|cashier", re.I), "accountassistant"),
    (re.compile(r"teacher|tgt|prt|pgt", re.I), "teacher"),
    (re.compile(r"principal", re.I), "principal"),
    (re.compile(r"\bhr\b|human resource", re.I), "hr"),
]


def map_role(designation: str) -> str:
    text = (designation or "").strip()
    if not text:
        return ""
    for pattern, role in _ROLE_BY_KEYWORD:
        if pattern.search(text):
            return role
    return ""


def primary_email(raw: str) -> str:
    """First valid-looking address from a cell that may list several."""
    text = (raw or "").strip()
    if not text:
        return ""
    parts = re.split(r"[,;/|\s]+", text)
    for part in parts:
        candidate = part.strip().lower()
        if "@" in candidate and "." in candidate.split("@", 1)[-1]:
            return candidate
    return text.lower()


def parse_xlsx(path: Path) -> list[dict[str, str]]:
    """Return sheet rows as column-letter maps. Requires openpyxl when file exists."""
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(
            f"Staff roster Excel not found at {path}. "
            "Place a redacted workbook there or set QMIS_STAFF_XLSX."
        )
    try:
        from openpyxl import load_workbook
    except ImportError as exc:  # pragma: no cover
        raise RuntimeError("openpyxl is required to parse the staff roster Excel") from exc

    wb = load_workbook(path, read_only=True, data_only=True)
    ws = wb.active
    rows: list[dict[str, str]] = []
    for excel_row in ws.iter_rows(values_only=True):
        mapped: dict[str, str] = {}
        for index, value in enumerate(excel_row):
            letter = chr(ord("A") + index) if index < 26 else f"COL{index}"
            mapped[letter] = "" if value is None else str(value).strip()
        rows.append(mapped)
    wb.close()
    return rows
