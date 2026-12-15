# QMIS School ERP

The school ERP for **Queen Mira International School**. It has two parts:

| Part | Location | Stack |
|---|---|---|
| Web app | repo root (`src/`) | React 19, Vite 8, Tailwind CSS 4, React Router 7 |
| API | [`backend/`](backend/) | Python 3.11+, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL or SQLite |

**This monorepo (`QMIS_new`) is the source of truth** for day-to-day development.  
DevOps deploy mirrors (no app-logic fork):

| Deploy repo | URL |
|---|---|
| Frontend | [Heuristic-Labs/QMIS_frontend](https://github.com/Heuristic-Labs/QMIS_frontend) |
| Backend | [Heuristic-Labs/QMIS_backend](https://github.com/Heuristic-Labs/QMIS_backend) |

How to refresh mirrors after a release: [docs/DEPLOY_MIRRORS.md](docs/DEPLOY_MIRRORS.md).

Each role signs in to its own portal: Super Admin, Admin, Principal, Director, Teacher, Coordinator, Student, Parent, Front Office (PRM), HR, Account Head, Librarian, Gate Keeper, Transport, Operations managers, Auditors, and others. The portals cover admissions, academics (lesson plans, marks, exams), attendance (including eSSL biometric push), fees and accounting, HR and payroll, gate passes, transport tracking, tasks, leave, escalations, and audits.

---

## Quick start

You need **Node.js 20+**, **Python 3.11+**, and optionally **PostgreSQL 16+**. If Postgres isn't installed, SQLite works for local development.

### 1. Backend (API on port 8000)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
copy .env.example .env          # or: cp .env.example .env
```

Edit `backend/.env`:

- Keep `ENVIRONMENT=development`. With any other value the API treats the run as production and refuses to start on the placeholder secrets.
- Set `DATABASE_URL`. You can use either database:
  - Postgres: `postgresql+psycopg://postgres:<password>@localhost:5432/qmis_erp` (create the `qmis_erp` database first)
  - SQLite: `sqlite+pysqlite:///./qmis_erp_local.db`

Then migrate and run:

```bash
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Swagger: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/api/v1/health

In development, the first boot seeds one demo account per main role (`admin@qmis.edu`, `hr@qmis.edu`, `accounthead@qmis.edu`, …). The demo passwords are in `backend/.env.example` and `backend/app/core/config.py`. Don't copy them into tickets or chat.

On Windows with Postgres 17, the shortcut `backend\run-local.bat` creates the database and starts the API. On macOS and Linux, use `backend/run-local.sh`.

### 2. Frontend (Vite on port 5173)

From the repo root:

```bash
npm ci
copy .env.example .env.local    # or: cp .env.example .env.local
npm run dev
```

Open http://localhost:5173 and choose a profile. If Vite picks a different port, add that port to `CORS_ORIGINS` in `backend/.env` and restart the API.

---

## Configuration

### Frontend (`.env.local`)

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | API base URL |
| `VITE_USE_API_AUTH` | `true` | Sign in through the API |
| `VITE_USE_API_ADMISSIONS`, `VITE_USE_API_FINANCE`, `VITE_USE_API_TASKS` | `true` | Use the API for these modules |
| `VITE_USE_API_<MODULE>` (students, attendance, leave, escalations, notifications, employees, classes, documents, announcements, calendar, TC, activities, communication, dashboard, admin users) | follows `VITE_USE_API_AUTH` | Set one to `false` to fall back to that screen's browser-only demo data (localStorage) |
| `VITE_ENABLE_DEMO_LOGINS` | `false` | Offline demo sign-in. Works in dev builds only and is stripped from production builds |

The flag logic is in [src/services/apiClient.js](src/services/apiClient.js).

### Backend (`backend/.env`)

[backend/.env.example](backend/.env.example) documents every key. The main groups are:

- **Core:** `ENVIRONMENT`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, `OTP_DEBUG`
- **Integrations:** `INTEGRATIONS_MODE` (`demo` queues to a local outbox, `live` sends for real, empty means not configured), plus Razorpay, SMTP, WhatsApp, and ProTrack365 GPS
- **Attendance devices:** `ESSL_ADMS_ENABLED`, `ESSL_*`, `ATTENDANCE_AUTO_SYNC_*`

Never commit `.env`, `.env.local`, or real credentials.

---

## Scripts and tests

| Command | Where | Purpose |
|---|---|---|
| `npm run dev` | root | Vite dev server |
| `npm run build` / `npm run preview` | root | Production build and local preview |
| `npm run lint` | root | ESLint |
| `npm test` | root | Unit tests (`node --test` over `src/**/__tests__`) |
| `node tests/e2e/run-all.js` | root | Tiered frontend scenario suite (tiers 1–5) |
| `pytest` | `backend/` | API test suite (`backend/tests`) |
| `alembic upgrade head` | `backend/` | Apply database migrations |

`backend/scripts/` holds operational scripts: seeding, smoke tests, staff-login provisioning, and DB backup. Some of them act on a live database, so read a script before you run it.

---

## Project layout

```text
.
├── src/
│   ├── main.jsx, App.jsx     # bootstrap, auth gate, role → layout switch
│   ├── constants/roles.js    # role IDs and each role's home path
│   ├── context/              # auth, active student, parent's selected child
│   ├── Layout/               # one shell per role (sidebar, header, breadcrumb)
│   ├── Routes/               # one route tree per role
│   ├── Pages/<Role>/         # role-specific screens
│   ├── Common/               # shared screens and UI (tasks, leave, inbox, …)
│   └── services/             # API client and per-module API calls
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI app
│   │   ├── api/v1/endpoints/ # one router per domain (finance, hr, admissions, …)
│   │   ├── models/ schemas/ services/ permissions/
│   │   └── core/             # settings, DB engine, security
│   ├── alembic/              # migrations
│   ├── tests/                # pytest suite
│   └── docs/                 # backend architecture and API notes
├── tests/e2e/                # frontend scenario tests
├── docs/                     # setup guides, integration trackers, reports
└── vercel.json               # SPA rewrite for static hosting
```

### Adding a screen

A new page needs four connections:

1. A route in `src/Routes/<Role>Routes.jsx`
2. A sidebar entry in `src/Common/CommonSidebar/Components/sidebarLinks.js`
3. A title in `src/Common/CommonHeader/Components/TitleMappings.jsx`
4. A breadcrumb in `src/Common/CommonBreadcrumb/breadcrumbMappings.js`

### Adding an API module

Add the model (`app/models/`), schemas (`app/schemas/`), service (`app/services/`), and router (`app/api/v1/endpoints/`). Register the router, then add an Alembic migration. Every business table carries `campus_id`, and permissions are checked on the server, not just in the UI.

---

## Further reading

| Doc | What it covers |
|---|---|
| [docs/QMIS_NEW_DEVELOPER_SETUP.md](docs/QMIS_NEW_DEVELOPER_SETUP.md) | Full clean-machine setup |
| [docs/LOCAL_DEVELOPMENT_SETUP.md](docs/LOCAL_DEVELOPMENT_SETUP.md) | Windows local setup with SQLite |
| [backend/README.md](backend/README.md) | Backend details |
| [backend/docs/ARCHITECTURE_OVERVIEW.md](backend/docs/ARCHITECTURE_OVERVIEW.md) | API architecture |
| [backend/docs/FRONTEND_INTEGRATION.md](backend/docs/FRONTEND_INTEGRATION.md) | How the UI talks to the API |
| [docs/QMIS_PRODUCTION_DATABASE_SCHEMA.md](docs/QMIS_PRODUCTION_DATABASE_SCHEMA.md) | Database schema |
| [docs/ESSL_ADMS_LIVE.md](docs/ESSL_ADMS_LIVE.md) | Biometric device integration |
| [docs/FRONTEND_DEMO_REFERENCE.md](docs/FRONTEND_DEMO_REFERENCE.md) | Screen-by-screen route, field, and storage-key reference (written for the original browser-only demo) |

---

## License

Apache 2.0. See [LICENSE](LICENSE).
