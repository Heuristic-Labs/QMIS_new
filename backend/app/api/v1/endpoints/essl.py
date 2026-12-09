"""Admin/HR controls for eSSL biometric: status, devices, mappings, CSV import."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Body, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.deps import get_current_user, require_any
from app.models import User
from app.services import essl_adms as adms
from app.services.errors import fail

router = APIRouter(prefix="/api/v1/essl", tags=["essl"])


@router.get("/status")
def essl_status(
    db: Session = Depends(get_db),
    user: User = Depends(require_any("ops.read", "attendance.write", "hr.read")),
) -> dict:
    _ = user
    return adms.status_snapshot(db)


@router.get("/devices")
def essl_devices(
    user: User = Depends(require_any("ops.read", "attendance.write", "hr.read")),
) -> list[dict]:
    _ = user
    return [dict(d) for d in adms.KNOWN_DEVICES]


@router.get("/mappings")
def essl_mappings(
    db: Session = Depends(get_db),
    user: User = Depends(require_any("ops.read", "attendance.write", "hr.read")),
) -> list[dict]:
    _ = user
    campus_id = adms.resolve_campus_id(db)
    return list(adms.load_mappings(db, campus_id).values())


@router.put("/mappings")
def essl_put_mappings(
    body: list[dict[str, Any]] | dict[str, Any] = Body(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_any("attendance.write", "hr.write", "ops.write")),
    validateErp: bool = True,
) -> dict:
    _ = user
    rows = body if isinstance(body, list) else body.get("mappings") or []
    if not isinstance(rows, list):
        fail(400, "validation_error", "Send a list of mappings or {mappings: [...]}.")
    campus_id = adms.resolve_campus_id(db)
    result = adms.save_mappings(db, campus_id, rows, require_existing_erp=validateErp)
    db.commit()
    return result


@router.get("/mappings/report")
def essl_mapping_report(
    db: Session = Depends(get_db),
    user: User = Depends(require_any("ops.read", "attendance.write", "hr.read")),
) -> dict:
    _ = user
    return adms.mapping_report(db)


@router.post("/import-csv")
async def essl_import_csv(
    db: Session = Depends(get_db),
    user: User = Depends(require_any("attendance.write", "hr.write", "ops.write")),
    file: UploadFile = File(...),
) -> dict:
    """Option A path: upload eTimeTrackLite Log Records Excel/CSV export."""
    _ = user
    raw = await file.read()
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("latin-1", errors="replace")
    if not text.strip():
        fail(400, "validation_error", "CSV file is empty.")
    campus_id = adms.resolve_campus_id(db)
    result = adms.import_csv_text(db, campus_id, text)
    return result


@router.post("/ingest-attlog")
async def essl_ingest_attlog_manual(
    db: Session = Depends(get_db),
    user: User = Depends(require_any("attendance.write", "hr.write", "ops.write")),
    body: dict[str, Any] = Body(...),
) -> dict:
    """Manual ATTLOG paste for lab / pilot without pointing a device yet."""
    _ = user
    sn = str(body.get("serial") or body.get("SN") or "").strip()
    payload = body.get("attlog") or body.get("body") or ""
    if not sn or not payload:
        fail(400, "validation_error", "serial and attlog are required.")
    if not adms.adms_enabled():
        fail(503, "essl_disabled", "Enable ESSL_ADMS_ENABLED or RFID_IMPORT_ENABLED first.")
    return adms.ingest_attlog(db, sn=sn, body=str(payload))
