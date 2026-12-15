# Deploy mirrors (frontend / backend)

Day-to-day development stays in **[Heuristic-Labs/QMIS_new](https://github.com/Heuristic-Labs/QMIS_new)** (this monorepo).

DevOps deploys from separate repos:

| Mirror | URL | Contents |
|---|---|---|
| Frontend | https://github.com/Heuristic-Labs/QMIS_frontend | Vite app (`src/`, `package.json`, …) |
| Backend | https://github.com/Heuristic-Labs/QMIS_backend | FastAPI app (monorepo `backend/` as repo root) |

## Monorepo remotes (optional)

```bash
git remote add qmis-frontend https://github.com/Heuristic-Labs/QMIS_frontend.git
git remote add qmis-backend https://github.com/Heuristic-Labs/QMIS_backend.git
```

## Sync after a release commit

Sibling folders `../QMIS_frontend` and `../QMIS_backend` are used by default.

**Windows (PowerShell):**

```powershell
.\scripts\sync-deploy-mirrors.ps1 -Push
```

**macOS / Linux:**

```bash
chmod +x scripts/sync-deploy-mirrors.sh
./scripts/sync-deploy-mirrors.sh --push
```

Omit `-Push` / `--push` to refresh local mirror folders only.

## DevOps notes

- **Frontend:** `npm ci` → set `VITE_API_BASE_URL` → `npm run build` → publish `dist/`
- **Backend:** clone is the API root (no `cd backend`) → `pip install -r requirements.txt` → `alembic upgrade head` → `uvicorn app.main:app`
- Keep `ESSL_ADMS_ENABLED=false` in production until explicitly approved
- Do not commit `.env` secrets into either mirror
