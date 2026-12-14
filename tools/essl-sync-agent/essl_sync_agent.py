#!/usr/bin/env python3
"""QMIS eSSL sync agent - eTimeTrackLite database -> QMIS ERP.

Runs on a school PC that can reach the eTimeTrackLite MS SQL database (SW\\SQLEXPRESS_ESSL,
database esslweb2022). It only READS punches; devices stay pointed at eTimeTrackLite, so the
existing parent SMS keeps working. New punches are pushed over HTTPS to
/api/v1/essl/agent/punches. The local watermark only advances after the ERP confirms a batch,
and the ERP de-duplicates (device SN + user ID + timestamp), so resending is always safe.

Commands:
  python essl_sync_agent.py discover     # show tables/columns found in the eTTL database
  python essl_sync_agent.py check        # test SQL + ERP connectivity, no data sent
  python essl_sync_agent.py dry-run      # print the punches that would be sent
  python essl_sync_agent.py once         # one sync pass (use with Task Scheduler)
  python essl_sync_agent.py loop         # run forever, every interval_seconds
  python essl_sync_agent.py push-users   # upload eTTL user list (ID, name, department)

Compatible with Python 3.8+ (the eTimeTrackLite PC may run Windows 7).
"""

from __future__ import annotations

import argparse
import configparser
import json
import logging
import logging.handlers
import os
import platform
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from datetime import date, datetime
from typing import Any, Callable, Dict, Iterable, List, Optional, Tuple

VERSION = "1.0.0"
HERE = os.path.dirname(os.path.abspath(__file__))
log = logging.getLogger("essl_sync_agent")

_IDENT = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")
_MONTHLY = re.compile(r"_(\d{1,2})_(\d{4})$")


# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

DEFAULTS = {
    "erp": {
        "base_url": "",
        "agent_token": "",
        "agent_id": "",
        "verify_tls": "true",
        "timeout_seconds": "30",
    },
    "sql": {
        # Full ODBC string wins when set. Otherwise built from the fields below.
        "connection_string": "",
        "driver": "",  # blank = first available of ODBC Driver 18/17 / SQL Server Native Client / SQL Server
        "server": r"localhost\SQLEXPRESS_ESSL",
        "database": "esslweb2022",
        "username": "",
        "password": "",
        "trusted_connection": "false",
    },
    "etimetrack": {
        # eTimeTrackLite keeps one log table per month: DeviceLogs_<M>_<YYYY>.
        "logs_table_prefix": "DeviceLogs",
        "col_log_id": "DeviceLogId",
        "col_user_id": "UserId",
        "col_log_date": "LogDate",
        "col_device_id": "DeviceId",
        "col_direction": "Direction",
        "col_verify": "",
        "devices_table": "Devices",
        "devices_col_id": "DeviceId",
        "devices_col_serial": "SerialNumber",
        "employees_table": "Employees",
        "employees_col_code": "EmployeeCode",
        "employees_col_name": "EmployeeName",
        "employees_col_department_id": "DepartmentId",
        "employees_col_designation": "Designation",
        "employees_col_card": "CardNumber",
        "departments_table": "Departments",
        "departments_col_id": "DepartmentId",
        "departments_col_name": "DepartmentFName",
    },
    "sync": {
        # Only punches on/after this date are sent (YYYY-MM-DD). Blank = the day of first run.
        "start_date": "",
        "batch_size": "500",
        # Re-read this many log IDs below the watermark each pass, in case eTimeTrackLite
        # committed rows out of ID order. The ERP ignores duplicates, so this is safe.
        "rescan_ids": "50",
        "interval_seconds": "120",
        "state_file": "state.json",
        "log_file": "essl_sync_agent.log",
    },
}


class Config:
    def __init__(self, parser: configparser.ConfigParser, path: str) -> None:
        self.parser = parser
        self.path = path

    def get(self, section: str, key: str) -> str:
        env = os.environ.get("QMIS_ESSL_%s_%s" % (section.upper(), key.upper()))
        if env is not None:
            return env.strip()
        return self.parser.get(section, key, fallback=DEFAULTS[section][key]).strip()

    def flag(self, section: str, key: str) -> bool:
        return self.get(section, key).lower() in {"1", "true", "yes", "on"}

    def ident(self, section: str, key: str) -> str:
        value = self.get(section, key)
        if value and not _IDENT.match(value):
            raise SystemExit("Config [%s] %s=%r is not a plain SQL identifier." % (section, key, value))
        return value

    def resolve(self, relpath: str) -> str:
        return relpath if os.path.isabs(relpath) else os.path.join(os.path.dirname(self.path), relpath)


def load_config(path: str) -> Config:
    parser = configparser.ConfigParser(interpolation=None)
    if os.path.exists(path):
        parser.read(path, encoding="utf-8")
    elif not os.environ.get("QMIS_ESSL_ERP_BASE_URL"):
        raise SystemExit("Config file not found: %s (copy config.example.ini to config.ini)" % path)
    return Config(parser, path)


# ---------------------------------------------------------------------------
# SQL access (read-only)
# ---------------------------------------------------------------------------

_DRIVER_PREFERENCE = (
    "ODBC Driver 18 for SQL Server",
    "ODBC Driver 17 for SQL Server",
    "SQL Server Native Client 11.0",
    "SQL Server",
)


def build_connection_string(cfg: Config) -> str:
    explicit = cfg.get("sql", "connection_string")
    if explicit:
        return explicit
    import pyodbc  # noqa: WPS433 - optional dependency, only needed on the school PC

    driver = cfg.get("sql", "driver")
    if not driver:
        installed = set(pyodbc.drivers())
        driver = next((d for d in _DRIVER_PREFERENCE if d in installed), "SQL Server")
    parts = [
        "DRIVER={%s}" % driver,
        "SERVER=%s" % cfg.get("sql", "server"),
        "DATABASE=%s" % cfg.get("sql", "database"),
        "APP=QMIS eSSL sync agent",
    ]
    if cfg.flag("sql", "trusted_connection"):
        parts.append("Trusted_Connection=yes")
    else:
        parts.append("UID=%s" % cfg.get("sql", "username"))
        parts.append("PWD={%s}" % cfg.get("sql", "password").replace("}", "}}"))
    if driver.startswith("ODBC Driver 18"):
        # Local SQL Express uses a self-signed certificate.
        parts.append("TrustServerCertificate=yes")
    return ";".join(parts)


def connect_mssql(cfg: Config):
    import pyodbc  # noqa: WPS433

    conn = pyodbc.connect(build_connection_string(cfg), timeout=15, autocommit=True)
    return conn


class EttlDatabase:
    """Read-only queries against the eTimeTrackLite schema.

    `dialect` is "mssql" in production; "sqlite" exists only so the logic can be tested.
    """

    def __init__(self, conn, cfg: Config, dialect: str = "mssql") -> None:
        self.conn = conn
        self.cfg = cfg
        self.dialect = dialect

    def _rows(self, sql: str, params: Iterable[Any] = ()) -> List[tuple]:
        lowered = sql.lstrip().lower()
        if not lowered.startswith("select"):
            raise RuntimeError("Refusing to run a non-SELECT statement")
        cur = self.conn.cursor()
        try:
            cur.execute(sql, tuple(params))
            return [tuple(r) for r in cur.fetchall()]
        finally:
            cur.close()

    def list_tables(self) -> List[str]:
        if self.dialect == "sqlite":
            return [r[0] for r in self._rows("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")]
        return [
            r[0]
            for r in self._rows(
                "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME"
            )
        ]

    def list_columns(self, table: str) -> List[str]:
        if self.dialect == "sqlite":
            cur = self.conn.cursor()
            cur.execute("PRAGMA table_info(%s)" % table)
            cols = [r[1] for r in cur.fetchall()]
            cur.close()
            return cols
        return [
            r[0]
            for r in self._rows(
                "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = ? ORDER BY ORDINAL_POSITION",
                (table,),
            )
        ]

    def log_tables(self, since: date) -> List[str]:
        """Monthly DeviceLogs_<M>_<YYYY> tables from `since`'s month onward, oldest first."""
        prefix = self.cfg.ident("etimetrack", "logs_table_prefix")
        found: List[Tuple[Tuple[int, int], str]] = []
        for name in self.list_tables():
            if not name.lower().startswith(prefix.lower()):
                continue
            rest = name[len(prefix):]
            if rest == "":
                found.append(((0, 0), name))  # single non-monthly table
                continue
            m = _MONTHLY.search(name)
            if not m or rest != "_%s_%s" % (m.group(1), m.group(2)):
                continue
            month, year = int(m.group(1)), int(m.group(2))
            if (year, month) >= (since.year, since.month):
                found.append(((year, month), name))
        return [name for _, name in sorted(found)]

    def device_serials(self) -> Dict[str, str]:
        t = self.cfg.ident("etimetrack", "devices_table")
        cid = self.cfg.ident("etimetrack", "devices_col_id")
        csn = self.cfg.ident("etimetrack", "devices_col_serial")
        return {
            str(r[0]): str(r[1] or "").strip().upper()
            for r in self._rows("SELECT %s, %s FROM %s" % (cid, csn, t))
        }

    def fetch_logs(self, table: str, after_id: int, since: datetime, limit: int) -> List[dict]:
        if not _IDENT.match(table):
            raise RuntimeError("Unexpected table name %r" % table)
        c = {k: self.cfg.ident("etimetrack", k) for k in (
            "col_log_id", "col_user_id", "col_log_date", "col_device_id", "col_direction", "col_verify")}
        cols = [c["col_log_id"], c["col_user_id"], c["col_log_date"], c["col_device_id"]]
        cols.append(c["col_direction"] or "NULL")
        cols.append(c["col_verify"] or "NULL")
        where = "%s > ? AND %s >= ?" % (c["col_log_id"], c["col_log_date"])
        order = "ORDER BY %s" % c["col_log_id"]
        if self.dialect == "sqlite":
            sql = "SELECT %s FROM %s WHERE %s %s LIMIT %d" % (", ".join(cols), table, where, order, int(limit))
            since_param: Any = since.strftime("%Y-%m-%d %H:%M:%S")
        else:
            sql = "SELECT TOP (%d) %s FROM %s WHERE %s %s" % (int(limit), ", ".join(cols), table, where, order)
            since_param = since
        out = []
        for r in self._rows(sql, (int(after_id), since_param)):
            out.append(
                {
                    "logId": int(r[0]),
                    "userId": str(r[1] or "").strip(),
                    "logDate": r[2],
                    "deviceId": "" if r[3] is None else str(r[3]),
                    "direction": str(r[4] or "").strip(),
                    "verify": "" if r[5] is None else str(r[5]).strip(),
                }
            )
        return out

    def employees(self) -> List[dict]:
        e = self.cfg.ident("etimetrack", "employees_table")
        code = self.cfg.ident("etimetrack", "employees_col_code")
        name = self.cfg.ident("etimetrack", "employees_col_name")
        cols = set(c.lower() for c in self.list_columns(e))

        def opt(key: str) -> str:
            col = self.cfg.ident("etimetrack", key)
            return "e.%s" % col if col and col.lower() in cols else "NULL"

        dept_join = ""
        dept_expr = "NULL"
        dept_id = self.cfg.ident("etimetrack", "employees_col_department_id")
        d_table = self.cfg.ident("etimetrack", "departments_table")
        if dept_id and dept_id.lower() in cols and d_table in self.list_tables():
            d_id = self.cfg.ident("etimetrack", "departments_col_id")
            d_name = self.cfg.ident("etimetrack", "departments_col_name")
            dept_join = " LEFT JOIN %s d ON d.%s = e.%s" % (d_table, d_id, dept_id)
            dept_expr = "d.%s" % d_name
        sql = "SELECT e.%s, e.%s, %s, %s, %s FROM %s e%s" % (
            code, name, dept_expr, opt("employees_col_designation"), opt("employees_col_card"), e, dept_join)
        return [
            {
                "userId": str(r[0] or "").strip(),
                "name": str(r[1] or "").strip(),
                "department": str(r[2] or "").strip(),
                "designation": str(r[3] or "").strip(),
                "cardNumber": str(r[4] or "").strip(),
            }
            for r in self._rows(sql)
            if str(r[0] or "").strip()
        ]


# ---------------------------------------------------------------------------
# ERP client
# ---------------------------------------------------------------------------


class ErpError(RuntimeError):
    pass


def make_http_post(cfg: Config) -> Callable[[str, dict], dict]:
    base = cfg.get("erp", "base_url").rstrip("/")
    token = cfg.get("erp", "agent_token")
    if not base:
        raise SystemExit("Set [erp] base_url, e.g. https://erp.example.com/api/v1")
    if not token:
        raise SystemExit("Set [erp] agent_token (same value as ESSL_AGENT_TOKEN on the server).")
    if base.startswith("http://") and not re.match(r"^http://(127\.0\.0\.1|localhost)(:|/)", base):
        log.warning("ERP base_url is plain HTTP - the agent token and punches travel unencrypted.")
    timeout = float(cfg.get("erp", "timeout_seconds") or 30)
    context = None
    if base.startswith("https://") and not cfg.flag("erp", "verify_tls"):
        context = ssl._create_unverified_context()  # noqa: S323 - explicit opt-out in config
        log.warning("TLS verification disabled by config.")

    def post(path: str, payload: dict) -> dict:
        data = json.dumps(payload, default=str).encode("utf-8")
        req = urllib.request.Request(
            base + path,
            data=data,
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-ESSL-Agent-Token": token,
                "User-Agent": "qmis-essl-sync-agent/%s" % VERSION,
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout, context=context) as resp:
                return json.loads(resp.read().decode("utf-8") or "{}")
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:300]
            raise ErpError("HTTP %s from %s: %s" % (exc.code, path, detail))
        except (urllib.error.URLError, socket.timeout, OSError) as exc:
            raise ErpError("Cannot reach ERP at %s: %s" % (base, exc))

    return post


# ---------------------------------------------------------------------------
# State
# ---------------------------------------------------------------------------


def load_state(path: str) -> dict:
    if not os.path.exists(path):
        return {}
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def save_state(path: str, state: dict) -> None:
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump(state, fh, indent=2, sort_keys=True)
    os.replace(tmp, path)


def resolve_start(cfg: Config, state: dict) -> date:
    text = state.get("startDate") or cfg.get("sync", "start_date") or date.today().isoformat()
    try:
        return datetime.strptime(text[:10], "%Y-%m-%d").date()
    except ValueError:
        raise SystemExit("[sync] start_date must be YYYY-MM-DD, got %r" % text)


# ---------------------------------------------------------------------------
# Sync
# ---------------------------------------------------------------------------


def _fmt_dt(value: Any) -> str:
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M:%S")
    return str(value or "")[:19].replace("T", " ")


def to_punch(row: dict, serials: Dict[str, str]) -> Optional[dict]:
    serial = serials.get(row["deviceId"], "")
    if not serial or not row["userId"]:
        return None
    punch = {"serial": serial, "userId": row["userId"], "logDate": _fmt_dt(row["logDate"]), "direction": row["direction"]}
    if row.get("verify"):
        punch["verifyType"] = row["verify"]
    return punch


class SyncAgent:
    def __init__(self, cfg: Config, db: EttlDatabase, post: Optional[Callable[[str, dict], dict]], state_path: str) -> None:
        self.cfg = cfg
        self.db = db
        self.post = post
        self.state_path = state_path
        self.state = load_state(state_path)
        self.agent_id = cfg.get("erp", "agent_id") or socket.gethostname()
        self.batch_size = max(1, min(1000, int(cfg.get("sync", "batch_size") or 500)))
        self.rescan = max(0, int(cfg.get("sync", "rescan_ids") or 0))

    def heartbeat(self) -> dict:
        assert self.post is not None
        return self.post(
            "/essl/agent/heartbeat",
            {
                "agentId": self.agent_id,
                "info": {
                    "version": VERSION,
                    "host": socket.gethostname(),
                    "python": platform.python_version(),
                    "database": self.cfg.get("sql", "database"),
                    "since": self.state.get("startDate", ""),
                },
            },
        )

    def run_once(self, dry_run: bool = False) -> dict:
        start = resolve_start(self.cfg, self.state)
        if "startDate" not in self.state and not dry_run:
            self.state["startDate"] = start.isoformat()
            save_state(self.state_path, self.state)
        since = datetime(start.year, start.month, start.day)
        serials = self.db.device_serials()
        marks: Dict[str, int] = dict(self.state.get("watermarks") or {})
        summary = {"read": 0, "sent": 0, "rawStored": 0, "duplicates": 0, "rejected": 0, "skippedNoSerial": 0, "tables": []}
        heartbeat_needed = True

        for table in self.db.log_tables(start):
            mark = int(marks.get(table, 0))
            after = max(0, mark - self.rescan) if mark else 0
            while True:
                rows = self.db.fetch_logs(table, after, since, self.batch_size)
                if not rows:
                    break
                summary["read"] += len(rows)
                punches = []
                for row in rows:
                    p = to_punch(row, serials)
                    if p is None:
                        summary["skippedNoSerial"] += 1
                    else:
                        punches.append(p)
                last_id = rows[-1]["logId"]
                if dry_run:
                    for p in punches:
                        print(json.dumps(p))
                else:
                    if punches:
                        assert self.post is not None
                        result = self.post("/essl/agent/punches", {"agentId": self.agent_id, "punches": punches})
                        heartbeat_needed = False
                        summary["sent"] += len(punches)
                        for key in ("rawStored", "duplicates", "rejected"):
                            summary[key] += int(result.get(key) or 0)
                        for item in result.get("rejectedItems") or []:
                            log.warning("ERP rejected punch: %s", item)
                    # Only after the ERP accepted the batch.
                    marks[table] = max(int(marks.get(table, 0)), last_id)
                    self.state["watermarks"] = marks
                    self.state["lastSyncAt"] = datetime.now().isoformat(timespec="seconds")
                    save_state(self.state_path, self.state)
                after = last_id
                if len(rows) < self.batch_size:
                    break
            summary["tables"].append(table)
        if not dry_run and self.post is not None and heartbeat_needed:
            self.heartbeat()  # keep "last seen" fresh on quiet periods
        return summary

    def push_users(self) -> dict:
        assert self.post is not None
        users = self.db.employees()
        return self.post("/essl/agent/users", {"agentId": self.agent_id, "users": users})


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def setup_logging(cfg: Config, verbose: bool) -> None:
    level = logging.DEBUG if verbose else logging.INFO
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(message)s")
    root = logging.getLogger()
    root.setLevel(level)
    console = logging.StreamHandler(sys.stdout)
    console.setFormatter(fmt)
    root.addHandler(console)
    log_file = cfg.get("sync", "log_file")
    if log_file:
        fh = logging.handlers.RotatingFileHandler(cfg.resolve(log_file), maxBytes=2_000_000, backupCount=5, encoding="utf-8")
        fh.setFormatter(fmt)
        root.addHandler(fh)


def cmd_discover(db: EttlDatabase, cfg: Config) -> int:
    tables = db.list_tables()
    prefix = cfg.get("etimetrack", "logs_table_prefix")
    logs = [t for t in tables if t.lower().startswith(prefix.lower())]
    print("Tables: %d total, %d log tables" % (len(tables), len(logs)))
    print("Log tables (latest 6): %s" % ", ".join(logs[-6:]))
    interesting = logs[-1:] + [cfg.get("etimetrack", "devices_table"), cfg.get("etimetrack", "employees_table"),
                               cfg.get("etimetrack", "departments_table")]
    for t in interesting:
        if t in tables:
            print("\n%s columns: %s" % (t, ", ".join(db.list_columns(t))))
        else:
            print("\n%s: NOT FOUND" % t)
    try:
        serials = db.device_serials()
        print("\nDevices (%d): %s" % (len(serials), ", ".join("%s=%s" % kv for kv in sorted(serials.items()))))
    except Exception as exc:  # noqa: BLE001 - diagnostic command
        print("\nDevices query failed: %s" % exc)
    return 0


def main(argv: Optional[List[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="QMIS eSSL sync agent (eTimeTrackLite -> QMIS ERP)")
    ap.add_argument("command", choices=["discover", "check", "dry-run", "once", "loop", "push-users"])
    ap.add_argument("--config", default=os.path.join(HERE, "config.ini"))
    ap.add_argument("-v", "--verbose", action="store_true")
    args = ap.parse_args(argv)

    cfg = load_config(args.config)
    setup_logging(cfg, args.verbose)
    state_path = cfg.resolve(cfg.get("sync", "state_file"))

    try:
        conn = connect_mssql(cfg)
    except ImportError:
        log.error("pyodbc is not installed. Run: python -m pip install pyodbc")
        return 2
    except Exception as exc:  # noqa: BLE001 - surface driver/login errors plainly
        log.error("Cannot connect to the eTimeTrackLite database: %s", exc)
        return 2
    db = EttlDatabase(conn, cfg)

    if args.command == "discover":
        return cmd_discover(db, cfg)
    if args.command == "dry-run":
        summary = SyncAgent(cfg, db, None, state_path).run_once(dry_run=True)
        log.info("Dry run: %s", summary)
        return 0

    post = make_http_post(cfg)
    agent = SyncAgent(cfg, db, post, state_path)
    if args.command == "check":
        log.info("SQL OK: %d devices, log tables %s", len(db.device_serials()), db.log_tables(resolve_start(cfg, agent.state)))
        reply = agent.heartbeat()
        log.info("ERP OK: allowed serials %s", reply.get("allowedSerials"))
        return 0
    if args.command == "push-users":
        log.info("Uploaded user list: %s", agent.push_users())
        return 0
    if args.command == "once":
        try:
            log.info("Sync: %s", agent.run_once())
        except ErpError as exc:
            log.error("%s (will retry next run; nothing was skipped)", exc)
            return 1
        return 0

    interval = max(30, int(cfg.get("sync", "interval_seconds") or 120))
    log.info("Agent %s v%s looping every %ss", agent.agent_id, VERSION, interval)
    while True:
        try:
            log.info("Sync: %s", agent.run_once())
        except ErpError as exc:
            log.error("%s (will retry)", exc)
        except Exception as exc:  # noqa: BLE001 - keep the service alive; reconnect SQL
            log.exception("Sync failed: %s", exc)
            try:
                db.conn = connect_mssql(cfg)
            except Exception as reconnect_exc:  # noqa: BLE001
                log.error("SQL reconnect failed: %s", reconnect_exc)
        time.sleep(interval)


if __name__ == "__main__":
    sys.exit(main())
