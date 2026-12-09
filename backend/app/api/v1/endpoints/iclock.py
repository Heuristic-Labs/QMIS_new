"""Public eSSL / ZKTeco ADMS endpoints (no JWT — devices speak plain HTTP)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.services import essl_adms as adms

router = APIRouter(tags=["iclock"])


def _plain(text: str, status_code: int = 200) -> Response:
    return Response(content=text, media_type="text/plain", status_code=status_code)


@router.get("/iclock/cdata")
@router.get("/iclock/cdata.aspx")
async def iclock_cdata_get(
    SN: str = Query(default=""),
    options: str = Query(default=""),
    pushver: str = Query(default=""),
    pushcommkey: str = Query(default=""),
) -> Response:
    _ = pushver  # accepted for protocol compatibility (e.g. 2.4.1)
    expected = str(settings.essl_comm_key or "").strip()
    if expected and pushcommkey and pushcommkey != expected:
        return _plain("ERROR: Invalid Comm Key", status_code=403)
    return _plain(adms.option_response(SN))


@router.post("/iclock/cdata")
@router.post("/iclock/cdata.aspx")
async def iclock_cdata_post(
    request: Request,
    db: Session = Depends(get_db),
    SN: str = Query(default=""),
    table: str = Query(default=""),
    Stamp: str = Query(default=""),
) -> Response:
    raw = await request.body()
    table_name = (table or "").strip().upper()
    if table_name and table_name not in {"ATTLOG", "OPERLOG", "ATTPHOTO"}:
        return _plain("OK")
    if table_name in {"OPERLOG", "ATTPHOTO"}:
        # Acknowledge without storing photos/op logs for now.
        return _plain("OK")
    result = adms.ingest_attlog(db, sn=SN, body=raw, stamp=Stamp)
    return _plain(result.get("okText") or "OK: 0")


@router.get("/iclock/getrequest")
@router.get("/iclock/getrequest.aspx")
async def iclock_getrequest(SN: str = Query(default="")) -> Response:
    # No pending remote commands yet — keep devices happy.
    _ = SN
    return _plain("OK")
