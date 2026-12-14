"""eSSL / ZKTeco ADMS (iClock) punch ingest → campus biometric-attendance.

Devices push ATTLOG to /iclock/cdata. We store immutable raw punches, roll them into
day rows the attendance sync already understands, and resolve device User IDs via a
JSON mapping file (filled from the school ask sheet).
"""

from __future__ import annotations

import csv
import io
import json
import logging
import re
from datetime import date, datetime, time
from pathlib import Path
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.core.config import settings
from app.models import Campus, HrEmployee, OpsRecord, Student
from app.models.base import utcnow

log = logging.getLogger("uvicorn.error")

PUNCH_COLLECTION = "biometric-attendance"
RAW_COLLECTION = "biometric-raw"
MAPPINGS_COLLECTION = "essl-user-mappings"
ERROR_COLLECTION = "biometric-ingest-errors"

# Access panel — never treat as attendance punch source.
EXCLUDED_SERIALS = frozenset({"C3-200B", "C3200B"})

# Known campus machines from school eTimeTrackLite / ask sheet (LAN IP filled later).
KNOWN_DEVICES: tuple[dict, ...] = (
    {"name": "GATE1", "serial": "BJ2C193960454", "location": "Main gate", "attendance": True},
    {"name": "GATE2", "serial": "BJ2C221760806", "location": "Main gate", "attendance": True},
    {"name": "FRONT1", "serial": "BJ2C221860421", "location": "Front entry/exit", "attendance": True},
    {"name": "FRONT 2", "serial": "BJ2C221860416", "location": "Front entry/exit", "attendance": True},
    {"name": "FRONT 3", "serial": "BJ2C221860418", "location": "Front entry/exit", "attendance": True},
    {"name": "F1OUT", "serial": "BJ2C225060469", "location": "Front entry/exit", "attendance": True},
    {"name": "SOUT", "serial": "BJ2C225060468", "location": "Front entry/exit", "attendance": True},
    {"name": "THRID OUT", "serial": "BJ2C225060461", "location": "Front entry/exit", "attendance": True},
    {"name": "GROUNDSTAGE1", "serial": "BJ2C221760811", "location": "Ground stage", "attendance": True},
    {"name": "GROUNDSTAGE2", "serial": "BJ2C221860952", "location": "Ground stage", "attendance": True},
    {"name": "SWIMMINGPOOL", "serial": "BJ2C221860959", "location": "Swimming pool", "attendance": True},
    {"name": "SWIM CHILD", "serial": "BJ2C225060901", "location": "Swimming pool", "attendance": True},
    {"name": "Staff", "serial": "BJ2C225060891", "location": "Staff", "attendance": True, "pilot": True},
)

# Pilot staff User IDs from exported sample punches (ERP codes filled when school returns sheet).
SEED_MAPPINGS: tuple[dict, ...] = (
    {"deviceUserId": "3", "name": "Shalini Muruga Pandian", "kind": "Staff", "erpCode": "", "department": "AVP - Junior School"},
    {"deviceUserId": "79", "name": "Josephine Anne Sheebha Aruldass", "kind": "Staff", "erpCode": "", "department": "Joint Director - Admin"},
    {"deviceUserId": "80", "name": "Vaiyapuri Gurusamy", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "81", "name": "Aravinda Pandian.S", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "82", "name": "K.Rajalakshmi", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "86", "name": "Muthukumar", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "88", "name": "Alangaram.A", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "89", "name": "Chandralekha.R", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "101", "name": "S.Aarthy", "kind": "Staff", "erpCode": "", "department": "Admin"},
    {"deviceUserId": "104", "name": "Kalpana.K", "kind": "Staff", "erpCode": "", "department": "Admin"},
)

_STATUS_IN = {"0", "4"}
_STATUS_OUT = {"1", "5"}


def adms_enabled() -> bool:
    return bool(settings.essl_adms_enabled or settings.rfid_import_enabled)


def allowed_serials() -> set[str]:
    raw = str(settings.essl_allowed_serials or "").strip()
    if raw:
        serials = {s.strip().upper() for s in raw.split(",") if s.strip()}
    else:
        serials = {d["serial"].upper() for d in KNOWN_DEVICES}
    return {s for s in serials if s not in EXCLUDED_SERIALS and not s.startswith("C3-")}


def device_by_serial(sn: str) -> dict | None:
    key = str(sn or "").strip().upper()
    for d in KNOWN_DEVICES:
        if d["serial"].upper() == key:
            return dict(d)
    return None


def _fn_cutoff() -> time:
    text = str(settings.essl_fn_cutoff or "12:00").strip()
    try:
        hour, minute = [int(p) for p in text.split(":")[:2]]
        return time(hour, minute)
    except (ValueError, TypeError):
        return time(12, 0)


def resolve_campus_id(db: Session) -> UUID:
    configured = str(settings.essl_campus_id or "").strip()
    if configured:
        try:
            return UUID(configured)
        except ValueError:
            log.warning("ESSL_CAMPUS_ID is not a valid UUID; falling back to default campus")
    campus = db.scalar(select(Campus).where(Campus.code == "QMIS-MDU"))
    if campus is None:
        campus = db.scalar(select(Campus).order_by(Campus.created_at.asc()))
    if campus is None:
        raise RuntimeError("No campus available for eSSL punch ingest")
    return campus.id


def parse_attlog_line(line: str) -> dict | None:
    """PIN \\t DateTime \\t Status \\t VerifyType \\t WorkCode ..."""
    text = (line or "").strip()
    if not text:
        return None
    parts = re.split(r"[\t,]+", text)
    if len(parts) < 2:
        return None
    pin = parts[0].strip()
    stamp = parts[1].strip()
    try:
        when = datetime.strptime(stamp[:19], "%Y-%m-%d %H:%M:%S")
    except ValueError:
        try:
            when = datetime.fromisoformat(stamp.replace("Z", ""))
        except ValueError:
            return None
    status = parts[2].strip() if len(parts) > 2 else ""
    verify = parts[3].strip() if len(parts) > 3 else ""
    direction = "In" if status in _STATUS_IN else "Out" if status in _STATUS_OUT else ""
    return {
        "deviceUserId": pin,
        "punchedAt": when,
        "date": when.date().isoformat(),
        "clock": when.strftime("%H:%M"),
        "statusCode": status,
        "direction": direction,
        "verifyType": verify,
    }


def parse_attlog_body(body: str | bytes) -> tuple[list[dict], list[dict]]:
    """Return (parsed punches, invalid line diagnostics)."""
    if isinstance(body, bytes):
        text = body.decode("utf-8", errors="replace")
    else:
        text = body or ""
    rows: list[dict] = []
    invalid: list[dict] = []
    for idx, line in enumerate(text.replace("\r\n", "\n").replace("\r", "\n").split("\n"), start=1):
        if not line.strip():
            continue
        parsed = parse_attlog_line(line)
        if parsed:
            parsed["rawLine"] = line.strip()
            rows.append(parsed)
        else:
            invalid.append({"line": idx, "reason": "invalid_attlog_line", "preview": line.strip()[:80]})
    return rows, invalid


def validate_erp_code(db: Session, campus_id: UUID, kind: str, erp_code: str) -> dict:
    """Confirm ERP code exists. Never invent codes."""
    code = str(erp_code or "").strip()
    if not code:
        return {"ok": False, "reason": "empty_erp_code"}
    kind_l = str(kind or "Staff").strip().lower()
    if kind_l in {"student", "pupil"}:
        found = db.scalar(
            select(Student).where(Student.campus_id == campus_id, Student.admission_number == code)
        )
        if found is None:
            return {"ok": False, "reason": "student_not_found", "erpCode": code}
        return {"ok": True, "kind": "Student", "erpCode": code, "name": str(found.full_name or "").strip()}
    found = db.scalar(
        select(HrEmployee).where(HrEmployee.campus_id == campus_id, HrEmployee.employee_code == code)
    )
    if found is None:
        return {"ok": False, "reason": "employee_not_found", "erpCode": code}
    return {
        "ok": True,
        "kind": "Staff",
        "erpCode": code,
        "name": f"{found.first_name} {found.last_name}".strip(),
    }


def resolve_mapping(mappings: dict[str, dict], *, serial: str, pin: str) -> dict:
    """Prefer Device SN + PIN, then PIN-only."""
    pin_key = str(pin or "").strip()
    sn_key = f"{str(serial or '').strip().upper()}::{pin_key}"
    if sn_key in mappings:
        return dict(mappings[sn_key])
    if pin_key in mappings:
        return dict(mappings[pin_key])
    # Also allow rows stored with deviceSerial field matching this SN.
    for row in mappings.values():
        if str(row.get("deviceUserId") or "").strip() != pin_key:
            continue
        row_sn = str(row.get("deviceSerial") or "").strip().upper()
        if not row_sn or row_sn == str(serial or "").strip().upper():
            return dict(row)
    return {}


def _mappings_path() -> Path:
    root = Path(settings.upload_dir)
    root.mkdir(parents=True, exist_ok=True)
    return root / "essl_user_mappings.json"


def _mapping_index_key(row: dict) -> str:
    uid = str(row.get("deviceUserId") or "").strip()
    sn = str(row.get("deviceSerial") or "").strip().upper()
    if sn and uid:
        return f"{sn}::{uid}"
    return uid


def load_mappings(db: Session | None = None, campus_id: UUID | None = None) -> dict[str, dict]:
    """Index by PIN and optional DeviceSN::PIN. File/DB override seed."""
    by_id: dict[str, dict] = {}
    for m in SEED_MAPPINGS:
        by_id[m["deviceUserId"]] = dict(m)

    def _merge(rows: list) -> None:
        for row in rows or []:
            uid = str(row.get("deviceUserId") or "").strip()
            if not uid:
                continue
            cleaned = {**by_id.get(uid, {}), **row, "deviceUserId": uid}
            by_id[uid] = cleaned
            sn_key = _mapping_index_key(cleaned)
            if sn_key != uid:
                by_id[sn_key] = cleaned

    path = _mappings_path()
    if path.exists():
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            _merge(data if isinstance(data, list) else data.get("mappings", []))
        except (OSError, json.JSONDecodeError) as exc:
            log.warning("Could not read eSSL mappings file: %s", exc)
    if db is not None and campus_id is not None:
        rec = db.scalar(
            select(OpsRecord).where(
                OpsRecord.campus_id == campus_id,
                OpsRecord.collection == MAPPINGS_COLLECTION,
                OpsRecord.public_id == "MAPPINGS",
            )
        )
        if rec and isinstance(rec.body, dict):
            _merge(rec.body.get("mappings") or [])
    return by_id


def save_mappings(
    db: Session,
    campus_id: UUID,
    mappings: list[dict],
    *,
    require_existing_erp: bool = True,
) -> dict:
    cleaned = []
    rejected = []
    seen_pin: dict[str, str] = {}
    for row in mappings:
        uid = str(row.get("deviceUserId") or "").strip()
        if not uid:
            continue
        kind = str(row.get("kind") or row.get("role") or "Staff").strip() or "Staff"
        erp = str(row.get("erpCode") or row.get("employeeId") or row.get("admissionNumber") or "").strip()
        sn = str(row.get("deviceSerial") or "").strip().upper()
        item = {
            "deviceUserId": uid,
            "deviceSerial": sn,
            "name": str(row.get("name") or "").strip(),
            "kind": kind,
            "erpCode": erp,
            "department": str(row.get("department") or row.get("class") or "").strip(),
        }
        pin_scope = f"{sn}::{uid}" if sn else uid
        if pin_scope in seen_pin and seen_pin[pin_scope] != erp:
            rejected.append({**item, "reason": "duplicate_conflicting_mapping"})
            continue
        seen_pin[pin_scope] = erp
        if erp and require_existing_erp:
            check = validate_erp_code(db, campus_id, kind, erp)
            if not check.get("ok"):
                rejected.append({**item, "reason": check.get("reason") or "erp_not_found"})
                continue
            if not item["name"]:
                item["name"] = str(check.get("name") or "")
        cleaned.append(item)
    path = _mappings_path()
    path.write_text(json.dumps(cleaned, indent=2), encoding="utf-8")
    body = {"id": "MAPPINGS", "mappings": cleaned, "updatedAt": utcnow().isoformat()}
    found = db.scalar(
        select(OpsRecord).where(
            OpsRecord.campus_id == campus_id,
            OpsRecord.collection == MAPPINGS_COLLECTION,
            OpsRecord.public_id == "MAPPINGS",
        )
    )
    if found is None:
        db.add(OpsRecord(campus_id=campus_id, collection=MAPPINGS_COLLECTION, public_id="MAPPINGS", body=body))
    else:
        found.body = body
        found.updated_at = utcnow()
        flag_modified(found, "body")
    db.flush()
    return {"saved": len(cleaned), "mappings": cleaned, "rejected": rejected}


def _day_public_id(device_user_id: str, day: str, erp_code: str = "") -> str:
    code = (erp_code or "").strip()
    if code:
        return f"BIO-{code}-{day}"
    return f"BIO-DEV-{device_user_id}-{day}"


def _get_ops(db: Session, campus_id: UUID, collection: str, public_id: str) -> OpsRecord | None:
    return db.scalar(
        select(OpsRecord).where(
            OpsRecord.campus_id == campus_id,
            OpsRecord.collection == collection,
            OpsRecord.public_id == public_id,
        )
    )


def _upsert_ops(db: Session, campus_id: UUID, collection: str, public_id: str, body: dict) -> OpsRecord:
    found = _get_ops(db, campus_id, collection, public_id)
    if found is None:
        found = OpsRecord(campus_id=campus_id, collection=collection, public_id=public_id, body=body)
        db.add(found)
    else:
        found.body = body
        found.updated_at = utcnow()
        flag_modified(found, "body")
    db.flush()
    return found


def _apply_punch_to_day(body: dict, clock: str, direction: str, punched_at: datetime) -> dict:
    cutoff = _fn_cutoff()
    is_morning = punched_at.time() < cutoff
    half = "morning" if is_morning else "afternoon"
    cin_key = f"{half}CheckIn"
    cout_key = f"{half}CheckOut"
    status_key = f"{half}Status"

    if direction == "Out":
        body[cout_key] = clock
        body[status_key] = "Checked Out"
        if not body.get(cin_key):
            # Out without prior In still records presence for the half.
            body[cin_key] = body.get(cin_key) or clock
            if body.get(status_key) != "Checked Out":
                body[status_key] = "Checked In"
    elif direction == "In":
        if not body.get(cin_key):
            body[cin_key] = clock
        body[status_key] = "Checked In" if not body.get(cout_key) else "Checked Out"
    else:
        # Unknown direction: first punch = in, later = out for that half.
        if not body.get(cin_key):
            body[cin_key] = clock
            body[status_key] = "Checked In"
        else:
            body[cout_key] = clock
            body[status_key] = "Checked Out"

    morning_ok = bool(body.get("morningCheckIn") or body.get("morningCheckOut"))
    afternoon_ok = bool(body.get("afternoonCheckIn") or body.get("afternoonCheckOut"))
    if morning_ok and afternoon_ok:
        day_status = "Present"
    elif morning_ok or afternoon_ok:
        day_status = "Half Day"
    else:
        day_status = "Absent"
    body["dayStatus"] = day_status
    body["biometricStatus"] = day_status
    body["punchTime"] = body.get("morningCheckIn") or body.get("afternoonCheckIn") or clock
    body["lastSync"] = utcnow().isoformat()
    return body


def _record_ingest_error(db: Session, campus_id: UUID, payload: dict) -> None:
    err_id = f"ERR-{utcnow().strftime('%Y%m%d%H%M%S')}-{payload.get('reason', 'error')}"[:80]
    body = {**payload, "id": err_id, "ingestedAt": utcnow().isoformat()}
    _upsert_ops(db, campus_id, ERROR_COLLECTION, err_id, body)


def ingest_parsed_punches(
    db: Session,
    *,
    campus_id: UUID,
    serial: str,
    punches: list[dict],
    source: str = "ESSL ADMS",
    raw_payload: str = "",
) -> dict:
    mappings = load_mappings(db, campus_id)
    device = device_by_serial(serial) or {"name": serial, "serial": serial, "location": ""}
    stored_raw = 0
    duplicates = 0
    updated_days = 0
    unmapped = 0
    ingested_at = utcnow().isoformat()

    for punch in punches:
        uid = punch["deviceUserId"]
        day = punch["date"]
        when: datetime = punch["punchedAt"]
        raw_id = f"RAW-{serial}-{uid}-{when.strftime('%Y%m%d%H%M%S')}"
        mapping = resolve_mapping(mappings, serial=serial, pin=uid)
        erp = str(mapping.get("erpCode") or "").strip()
        kind = str(mapping.get("kind") or "Staff").strip() or "Staff"
        name = str(mapping.get("name") or "").strip() or f"Device user {uid}"
        mapping_status = "mapped" if erp else "pending"
        if not erp:
            unmapped += 1

        raw_body = {
            "id": raw_id,
            "deviceSerial": serial,
            "deviceName": device.get("name"),
            "deviceUserId": uid,
            "biometricPin": uid,
            "name": name,
            "erpCode": erp,
            "kind": kind,
            "mappingStatus": mapping_status,
            "date": day,
            "clock": punch["clock"],
            "direction": punch.get("direction") or "",
            "statusCode": punch.get("statusCode") or "",
            "verifyType": punch.get("verifyType") or "",
            "verificationMethod": punch.get("verifyType") or "",
            "source": source,
            "punchedAt": when.isoformat(sep=" "),
            "rawLine": punch.get("rawLine") or "",
            "rawPayload": (raw_payload or "")[:2000],
            "ingestedAt": ingested_at,
            "finalized": False,
        }
        if _get_ops(db, campus_id, RAW_COLLECTION, raw_id) is not None:
            duplicates += 1
            continue

        _upsert_ops(db, campus_id, RAW_COLLECTION, raw_id, raw_body)
        stored_raw += 1

        day_id = _day_public_id(uid, day, erp)
        existing = _get_ops(db, campus_id, PUNCH_COLLECTION, day_id)
        body = dict(existing.body) if existing and existing.body else {
            "id": day_id,
            "date": day,
            "source": source,
            "deviceUserId": uid,
            "deviceSerial": serial,
            "person": name,
            "role": kind,
            "morningCheckIn": "",
            "morningCheckOut": "",
            "afternoonCheckIn": "",
            "afternoonCheckOut": "",
            "morningStatus": "Absent",
            "afternoonStatus": "Absent",
            "finalized": False,
        }
        # Never overwrite a manually finalized / overridden row.
        if existing and existing.body and (
            existing.body.get("finalized") is True
            or str(existing.body.get("changedBy") or "").strip()
        ):
            continue

        body["person"] = name
        body["role"] = kind
        body["deviceUserId"] = uid
        body["biometricPin"] = uid
        body["deviceSerial"] = serial
        body["source"] = source
        body["mapped"] = bool(erp)
        body["mappingStatus"] = mapping_status
        body["finalized"] = False
        if erp:
            if kind.lower() in {"student", "pupil"}:
                body["admissionNumber"] = erp
                body["admissionNo"] = erp
                body.pop("employeeId", None)
            else:
                body["employeeId"] = erp
                body["employeeCode"] = erp
            body["finalStatus"] = body.get("finalStatus") or ""
        else:
            body["finalStatus"] = "Pending mapping"
            body.pop("employeeId", None)
            body.pop("admissionNumber", None)
        body = _apply_punch_to_day(body, punch["clock"], punch.get("direction") or "", when)
        # Provisional biometric status only — attendance sync / mentor override finalizes.
        if not erp:
            body["finalStatus"] = "Pending mapping"
        elif not body.get("finalStatus") or body.get("finalStatus") == "Pending mapping":
            body["finalStatus"] = body.get("biometricStatus") or body.get("dayStatus")
        body["finalized"] = False
        _upsert_ops(db, campus_id, PUNCH_COLLECTION, day_id, body)
        updated_days += 1

    db.commit()
    return {
        "accepted": len(punches),
        "rawStored": stored_raw,
        "duplicates": duplicates,
        "daysUpdated": updated_days,
        "unmapped": unmapped,
        "deviceSerial": serial,
    }


def ingest_attlog(db: Session, *, sn: str, body: str | bytes, stamp: str = "") -> dict:
    if not adms_enabled():
        return {"accepted": 0, "disabled": True, "okText": "OK: 0"}
    serial = str(sn or "").strip()
    raw_text = body.decode("utf-8", errors="replace") if isinstance(body, bytes) else (body or "")
    if not serial:
        return {"accepted": 0, "error": "missing_sn", "okText": "OK: 0"}
    if serial.upper() in EXCLUDED_SERIALS or serial.upper().startswith("C3-"):
        log.warning("eSSL punch from excluded access panel SN %s ignored", serial)
        return {"accepted": 0, "error": "excluded_device", "okText": "OK: 0"}
    if serial.upper() not in allowed_serials():
        log.warning("eSSL punch from unknown SN %s rejected", serial)
        try:
            campus_id = resolve_campus_id(db)
            _record_ingest_error(
                db,
                campus_id,
                {"reason": "unknown_sn", "deviceSerial": serial, "preview": raw_text[:120]},
            )
            db.commit()
        except Exception:
            db.rollback()
        return {"accepted": 0, "error": "unknown_sn", "okText": "OK: 0"}
    punches, invalid = parse_attlog_body(raw_text)
    campus_id = resolve_campus_id(db)
    for item in invalid:
        _record_ingest_error(db, campus_id, {**item, "deviceSerial": serial, "stamp": stamp})
    if not punches:
        db.commit()
        return {"accepted": 0, "invalidLines": len(invalid), "okText": "OK: 0", "stamp": stamp}
    result = ingest_parsed_punches(
        db,
        campus_id=campus_id,
        serial=serial,
        punches=punches,
        raw_payload=raw_text,
    )
    # Device expects OK: <count of records in this POST>, including duplicates acknowledged.
    result["okText"] = f"OK: {result['accepted']}"
    result["stamp"] = stamp
    result["invalidLines"] = len(invalid)
    return result


def option_response(sn: str) -> str:
    serial = str(sn or "").strip() or "UNKNOWN"
    # Minimal ADMS options so the device keeps pushing ATTLOG in realtime.
    lines = [
        f"GET OPTION FROM: {serial}",
        "ATTLOGStamp=9999",
        "OPERLOGStamp=9999",
        "ATTPHOTOStamp=9999",
        "ErrorDelay=60",
        "Delay=30",
        "TransTimes=00:00;23:59",
        "TransInterval=1",
        "TransFlag=TransData AttLog\tOpLog\tAttPhoto",
        "TimeZone=330",
        "Realtime=1",
        "Encrypt=0",
    ]
    return "\n".join(lines)


def import_csv_text(db: Session, campus_id: UUID, text: str, *, default_serial: str = "") -> dict:
    """Import eTimeTrackLite-style CSV/TSV: UserID, Name, DateTime, In/Out, Device SN."""
    sample = text.lstrip()[:2048]
    try:
        dialect = csv.Sniffer().sniff(sample, delimiters=",\t;")
    except csv.Error:
        dialect = csv.excel
        if "\t" in sample.splitlines()[0] if sample else "":
            dialect = csv.excel_tab
    reader = csv.DictReader(io.StringIO(text), dialect=dialect)
    punches: list[dict] = []
    serial_fallback = default_serial or next((d["serial"] for d in KNOWN_DEVICES if d.get("pilot")), KNOWN_DEVICES[0]["serial"])
    for row in reader:
        lowered = {str(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        pin = lowered.get("user id") or lowered.get("userid") or lowered.get("pin") or lowered.get("enrollnumber") or ""
        stamp = (
            lowered.get("date and time")
            or lowered.get("datetime")
            or lowered.get("date time")
            or lowered.get("punch time")
            or ""
        )
        if not pin or not stamp:
            # Try positional-ish combined date + time columns
            d = lowered.get("date") or ""
            t = lowered.get("time") or ""
            stamp = f"{d} {t}".strip()
        if not pin or not stamp:
            continue
        direction_raw = (lowered.get("in or out") or lowered.get("inout") or lowered.get("status") or "").lower()
        if "out" in direction_raw:
            status = "1"
        elif "in" in direction_raw:
            status = "0"
        else:
            status = ""
        sn = lowered.get("device serial number") or lowered.get("device sn") or lowered.get("serial") or serial_fallback
        line = f"{pin}\t{stamp}\t{status}\t1\t0\t0\t0"
        parsed = parse_attlog_line(line)
        if not parsed:
            continue
        parsed["rawLine"] = line
        punches.append({**parsed, "_serial": sn})

    by_sn: dict[str, list[dict]] = {}
    for p in punches:
        sn = p.pop("_serial", serial_fallback)
        by_sn.setdefault(sn, []).append(p)

    totals = {"accepted": 0, "rawStored": 0, "daysUpdated": 0, "unmapped": 0, "devices": []}
    for sn, group in by_sn.items():
        result = ingest_parsed_punches(db, campus_id=campus_id, serial=sn, punches=group, source="ESSL CSV")
        totals["accepted"] += result["accepted"]
        totals["rawStored"] += result["rawStored"]
        totals["daysUpdated"] += result["daysUpdated"]
        totals["unmapped"] += result["unmapped"]
        totals["devices"].append(sn)
    return totals


# ---------------------------------------------------------------------------
# On-site eTimeTrackLite sync agent (tools/essl-sync-agent)
# ---------------------------------------------------------------------------

AGENT_COLLECTION = "essl-agents"
DIRECTORY_COLLECTION = "essl-directory"
AGENT_SOURCE = "ESSL eTTL SYNC"
AGENT_MAX_BATCH = 1000


def agent_enabled() -> bool:
    return bool(str(settings.essl_agent_token or "").strip())


def _clean_agent_id(agent_id: str) -> str:
    text = re.sub(r"[^A-Za-z0-9_.-]", "-", str(agent_id or "").strip())[:60]
    return text or "agent"


def _direction_status(direction: str) -> str:
    text = str(direction or "").strip().lower()
    if text in {"in", "i", "0", "checkin", "check-in"}:
        return "0"
    if text in {"out", "o", "1", "checkout", "check-out"}:
        return "1"
    return ""


def record_agent_heartbeat(db: Session, campus_id: UUID, agent_id: str, info: dict | None = None, batch: dict | None = None) -> dict:
    aid = _clean_agent_id(agent_id)
    existing = _get_ops(db, campus_id, AGENT_COLLECTION, aid)
    body = dict(existing.body) if existing and existing.body else {"id": aid, "totals": {"accepted": 0, "rawStored": 0, "duplicates": 0, "rejected": 0}}
    now = utcnow().isoformat()
    body["lastSeenAt"] = now
    if info:
        body["info"] = {k: str(v)[:200] for k, v in info.items() if k in {"version", "host", "python", "database", "since"}}
    if batch is not None:
        totals = dict(body.get("totals") or {})
        for key in ("accepted", "rawStored", "duplicates", "rejected"):
            totals[key] = int(totals.get(key) or 0) + int(batch.get(key) or 0)
        body["totals"] = totals
        body["lastBatchAt"] = now
        body["lastBatch"] = {k: batch.get(k) for k in ("accepted", "rawStored", "duplicates", "rejected", "unmapped")}
        if batch.get("latestPunchAt"):
            prev = str(body.get("latestPunchAt") or "")
            body["latestPunchAt"] = max(prev, str(batch["latestPunchAt"]))
    _upsert_ops(db, campus_id, AGENT_COLLECTION, aid, body)
    db.commit()
    return body


def ingest_agent_punches(db: Session, campus_id: UUID, punches: list[dict]) -> dict:
    """Punches read from the eTimeTrackLite database by the on-site agent.

    Each item: {serial, userId, logDate: 'YYYY-MM-DD HH:MM:SS' (campus local), direction?, verifyType?}.
    Idempotent: the raw id is SN + PIN + timestamp, so a resent punch counts as a duplicate.
    """
    allowed = allowed_serials()
    rejected: list[dict] = []
    by_sn: dict[str, list[dict]] = {}
    latest = ""
    for idx, item in enumerate(punches):
        if not isinstance(item, dict):
            rejected.append({"index": idx, "reason": "not_an_object"})
            continue
        serial = str(item.get("serial") or "").strip().upper()
        pin = str(item.get("userId") or "").strip()
        stamp = str(item.get("logDate") or "").strip()
        if not serial or not pin or not stamp:
            rejected.append({"index": idx, "reason": "missing_field"})
            continue
        if serial in EXCLUDED_SERIALS or serial.startswith("C3-") or serial not in allowed:
            rejected.append({"index": idx, "reason": "serial_not_allowed", "serial": serial})
            continue
        status = _direction_status(item.get("direction") or "")
        verify = re.sub(r"[^0-9]", "", str(item.get("verifyType") or ""))[:3] or "1"
        line = f"{pin}\t{stamp[:19]}\t{status}\t{verify}\t0\t0"
        parsed = parse_attlog_line(line)
        if not parsed:
            rejected.append({"index": idx, "reason": "invalid_datetime", "preview": stamp[:30]})
            continue
        parsed["rawLine"] = line
        by_sn.setdefault(serial, []).append(parsed)
        punched = parsed["punchedAt"].isoformat(sep=" ")
        latest = max(latest, punched)

    totals = {"accepted": 0, "rawStored": 0, "duplicates": 0, "daysUpdated": 0, "unmapped": 0}
    for serial, group in by_sn.items():
        result = ingest_parsed_punches(db, campus_id=campus_id, serial=serial, punches=group, source=AGENT_SOURCE)
        for key in totals:
            totals[key] += int(result.get(key) or 0)
    return {**totals, "rejected": len(rejected), "rejectedItems": rejected[:50], "latestPunchAt": latest}


def save_agent_directory(db: Session, campus_id: UUID, agent_id: str, users: list[dict]) -> dict:
    """eTimeTrackLite employee list (device User ID → name / department) to help build mappings.

    Stored as reference only — it never sets ERP codes.
    """
    cleaned = []
    seen = set()
    for row in users:
        if not isinstance(row, dict):
            continue
        uid = str(row.get("userId") or "").strip()[:40]
        if not uid or uid in seen:
            continue
        seen.add(uid)
        cleaned.append(
            {
                "deviceUserId": uid,
                "name": str(row.get("name") or "").strip()[:120],
                "department": str(row.get("department") or "").strip()[:120],
                "designation": str(row.get("designation") or "").strip()[:120],
                "cardNumber": str(row.get("cardNumber") or "").strip()[:40],
            }
        )
    body = {"id": "DIRECTORY", "agentId": _clean_agent_id(agent_id), "users": cleaned, "updatedAt": utcnow().isoformat()}
    _upsert_ops(db, campus_id, DIRECTORY_COLLECTION, "DIRECTORY", body)
    db.commit()
    return {"saved": len(cleaned)}


def agent_summaries(db: Session, campus_id: UUID) -> list[dict]:
    rows = db.scalars(
        select(OpsRecord).where(OpsRecord.campus_id == campus_id, OpsRecord.collection == AGENT_COLLECTION)
    ).all()
    out = []
    for rec in rows:
        body = dict(rec.body or {})
        out.append(
            {
                "agentId": body.get("id"),
                "lastSeenAt": body.get("lastSeenAt"),
                "lastBatchAt": body.get("lastBatchAt"),
                "latestPunchAt": body.get("latestPunchAt"),
                "totals": body.get("totals") or {},
                "info": body.get("info") or {},
            }
        )
    return out


def mapping_report(db: Session) -> dict:
    campus_id = resolve_campus_id(db)
    mappings = load_mappings(db, campus_id)
    # Deduplicate by PIN(+SN) for reporting.
    unique_rows = {}
    for row in mappings.values():
        key = _mapping_index_key(row) or row.get("deviceUserId")
        unique_rows[key] = row
    with_code = [r for r in unique_rows.values() if str(r.get("erpCode") or "").strip()]
    without = [r for r in unique_rows.values() if not str(r.get("erpCode") or "").strip()]
    pending_raw = []
    for rec in db.scalars(
        select(OpsRecord).where(OpsRecord.campus_id == campus_id, OpsRecord.collection == RAW_COLLECTION)
    ).all():
        body = dict(rec.body or {})
        if body.get("mappingStatus") == "pending" or not str(body.get("erpCode") or "").strip():
            pending_raw.append(
                {
                    "id": body.get("id"),
                    "deviceSerial": body.get("deviceSerial"),
                    "biometricPin": body.get("biometricPin") or body.get("deviceUserId"),
                    "punchedAt": body.get("punchedAt"),
                }
            )
    return {
        "mappingsTotal": len(unique_rows),
        "mappingsWithErpCode": len(with_code),
        "mappingsMissingErpCode": len(without),
        "pendingPunchPins": pending_raw[:100],
        "pendingPunchCount": len(pending_raw),
    }


def status_snapshot(db: Session) -> dict:
    campus_id = resolve_campus_id(db)
    raw_count = len(
        db.scalars(
            select(OpsRecord).where(OpsRecord.campus_id == campus_id, OpsRecord.collection == RAW_COLLECTION)
        ).all()
    )
    day_count = len(
        db.scalars(
            select(OpsRecord).where(OpsRecord.campus_id == campus_id, OpsRecord.collection == PUNCH_COLLECTION)
        ).all()
    )
    report = mapping_report(db)
    agents = agent_summaries(db, campus_id)
    agent_stored = sum(int((a.get("totals") or {}).get("rawStored") or 0) for a in agents)
    return {
        "enabled": adms_enabled(),
        "campusId": str(campus_id),
        "database": "sqlite" if settings.is_sqlite else "postgresql",
        "timezone": settings.campus_timezone,
        "liveDeviceConnectivity": "agent" if agent_stored else "pending",
        # Stored ADMS rows may be from simulate_essl_device.py — not proof of a physical device.
        # Agent rows come from the school's eTimeTrackLite database, i.e. real device punches.
        "punchesStored": raw_count > 0,
        "realDevicePunchConfirmed": agent_stored > 0,
        "agentEnabled": agent_enabled(),
        "agents": agents,
        "devicesKnown": len(KNOWN_DEVICES),
        "allowedSerials": sorted(allowed_serials()),
        "excludedDevices": sorted(EXCLUDED_SERIALS),
        "rawPunches": raw_count,
        "dayRows": day_count,
        "mappings": report["mappingsTotal"],
        "mappingsWithErpCode": report["mappingsWithErpCode"],
        "mappingsMissingErpCode": report["mappingsMissingErpCode"],
        "pendingPunchCount": report["pendingPunchCount"],
        "fnCutoff": str(settings.essl_fn_cutoff or "12:00"),
        "pushPaths": ["/iclock/cdata", "/iclock/getrequest"],
        "pilotSerial": next((d["serial"] for d in KNOWN_DEVICES if d.get("pilot")), None),
        "existingEsslServer": "192.168.1.235:99",
        "note": "Live path: tools/essl-sync-agent reads eTimeTrackLite (devices stay pointed at it). Do not re-point machines.",
    }
