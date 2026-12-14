# QMIS eSSL sync agent

This agent copies biometric punches from the school's **eTimeTrackLite** database into the **QMIS ERP**.

```text
13 eSSL X990 devices ──push──▶ eTimeTrackLite (192.168.1.235:99) ──▶ parent SMS (unchanged)
                                       │
                                MS SQL esslweb2022
                                       │  read-only, every 2 min
                               essl_sync_agent.py  (school PC)
                                       │  HTTPS, outbound only
                                QMIS ERP /api/v1/essl/agent/punches
```

- **Nothing changes on the devices.** They keep pushing to eTimeTrackLite, so parent SMS and eTimeTrackLite reports keep working.
- **The agent only reads.** Use the read-only SQL login below; the agent also refuses to run any statement that isn't a `SELECT`.
- **No inbound ports or port-forwarding are needed.** The school PC only makes outbound HTTPS calls to the ERP.
- **Nothing is lost if the ERP is down.** The agent tracks progress in `state.json`, and it only moves past a batch after the ERP confirms it. The ERP ignores duplicates (same device + user + time), so re-sending is always safe.

---

## 1. On the ERP server (once)

1. Generate a token:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(48))"
   ```
2. Add it to the backend `.env` as `ESSL_AGENT_TOKEN=<token>`, then restart the API.
3. Check that `GET /api/v1/essl/status` (logged in as Admin or HR) shows `"agentEnabled": true`.

## 2. On the eTimeTrackLite PC

You can also use any PC that can reach `SW\SQLEXPRESS_ESSL`, as long as it stays on.

1. **Install Python 3.8 or newer.** Use 3.8.10 on Windows 7. Tick **Add Python to PATH** during setup.
2. **Copy this folder** to the PC, e.g. `C:\qmis-essl-sync\`.
3. **Install the SQL driver package:**
   ```bat
   cd C:\qmis-essl-sync
   python -m pip install -r requirements.txt
   ```
4. **Create the read-only SQL login.** Open `create_readonly_login.sql` in SQL Server Management Studio, set a strong password, and run it against `SW\SQLEXPRESS_ESSL`. Don't give the agent the `sa` login.
5. **Configure the agent.** Copy `config.example.ini` to `config.ini`, then fill in:
   - `[erp] base_url`: the ERP's public HTTPS address ending in `/api/v1`
   - `[erp] agent_token`: the token from step 1
   - `[sql] password`: the read-only login's password
   - `[sync] start_date`: the first day to import, e.g. today
6. **Check the database layout:**
   ```bat
   python essl_sync_agent.py discover
   ```
   You should see `DeviceLogs_<month>_<year>` tables and a list of 13 devices with `BJ2C…` serials. If any table or column shows **NOT FOUND**, change its name in the `[etimetrack]` section of `config.ini`.
7. **Preview without sending anything:**
   ```bat
   python essl_sync_agent.py dry-run
   ```
8. **Test the connection to the ERP:**
   ```bat
   python essl_sync_agent.py check
   ```
9. **Do a first real sync:**
   ```bat
   python essl_sync_agent.py once
   ```
10. **Upload the user list (optional).** This sends device user IDs, names, and departments so mappings are easier to build:
    ```bat
    python essl_sync_agent.py push-users
    ```
    The list appears at `GET /api/v1/essl/directory`. It never sets ERP codes by itself.
11. **Schedule it.** From an **Administrator** command prompt, run `install_task.bat`. It creates a Windows task that runs every 2 minutes as SYSTEM.

## 3. Confirm real data is arriving

In `GET /api/v1/essl/status`, look for:
- `"realDevicePunchConfirmed": true`
- `agents[].lastSeenAt` updating every few minutes
- `agents[].latestPunchAt` close to the current time during school hours

Punches show up immediately in the Biometric attendance screen. They only turn into an employee's or student's attendance once that device user ID is **mapped** to an ERP code (`PUT /api/v1/essl/mappings`). Until then, they're stored with the status "Pending mapping".

## Troubleshooting

| Symptom | Fix |
|---|---|
| `pyodbc is not installed` | Run `python -m pip install pyodbc` |
| `Login failed for user` | Check the `[sql]` username and password. SQL Server must allow SQL logins (it does if eTimeTrackLite uses `sa`). |
| `Data source name not found` / `driver` error | Leave `driver` blank, or install "ODBC Driver 17 for SQL Server" |
| `Cannot reach ERP` | Check `base_url` and the PC's internet access. Nothing is skipped; the next run catches up. |
| `HTTP 401` | `agent_token` doesn't match `ESSL_AGENT_TOKEN` on the server |
| `HTTP 503 essl_agent_disabled` | `ESSL_AGENT_TOKEN` isn't set on the server |
| ERP rejected punch `serial_not_allowed` | The device serial isn't in the ERP's allowed list. Add it to `ESSL_ALLOWED_SERIALS` or `KNOWN_DEVICES`. |
| Need to resend history | Stop the task, delete `state.json`, set `start_date`, then run `once`. Duplicates are ignored. |

Logs are written to `essl_sync_agent.log`, next to the script. Old logs rotate at 2 MB, and 5 are kept.
