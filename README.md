# CvSU Library Reserve

Library computer and study-area reservation system for Cavite State University, Don Severino de las Alas Campus (Main Library).

**Stack:** React (Vite) + Tailwind + Lucide + React Router · Node/Express · MongoDB/Mongoose · JWT, bcrypt, RBAC, zod validation, rate limiting, helmet.

## Folder structure

```
cvsu-library-reserve/
├── server/
│   └── src/
│       ├── models/        User, Resource, Reservation, Notification, LibrarySettings, ActivityLog
│       ├── middleware/    auth (JWT + RBAC), validate (zod), errorHandler
│       ├── controllers/   auth, resource, reservation (rules engine), misc (users, settings, reports, logs, notifications)
│       ├── routes/        index.js (all /api routes)
│       ├── utils/         helpers, schemas (zod)
│       ├── server.js      app + 1-minute auto-release / reminder scheduler
│       └── seed.js        sample data
└── client/
    └── src/
        ├── components/    Layout, NotificationBell, ResourceTile, ResourceMonitor, ui
        ├── context/       AuthContext
        ├── pages/         Login, Viewer, student/, staff/, admin/
        └── api.js, App.jsx, main.jsx
```

## Setup

Requirements: Node.js 18+, MongoDB running locally (or an Atlas URI).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # then set JWT_SECRET (and MONGO_URI if not local)
npm run seed                # loads demo users, 10 PCs, study rooms/tables, sample reservations
npm run dev                 # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api` to port 5000. For production, run `npm run build` in `client/`, serve `dist/`, and set `VITE_API_URL` and `CLIENT_ORIGIN` accordingly.

## Demo accounts (created by the seed)

| Role | ID | Password |
|---|---|---|
| Student | `202210123` | `Student@12345` |
| Staff | `STAFF-001` | `Staff@12345` |
| Admin | `ADMIN-001` | `Admin@12345` |
| Viewer | `VIEWER-001` | `Viewer@12345` |

The login page has one-click demo buttons. **Before deploying**, set `VITE_ENABLE_DEMO=false` in the client, and change or delete these accounts.

## How the rules work

- **Zero double-booking:** every create/reschedule checks non-cancelled, non-no-show reservations for the same resource and date with `newStart < existingEnd AND newEnd > existingStart`; overlaps return HTTP 409.
- **Rule enforcement:** library hours, max duration, advance-booking window, past-time checks, group size vs. capacity, and max active bookings per user all come from `LibrarySettings`.
- **Auto-release:** every minute the server marks `confirmed` reservations as `no_show` once `startTime + gracePeriodMinutes` passes (pending requests that never got approved are cancelled). Staff can also run it on demand from the dashboard (`POST /api/reservations/release`).
- **Reminders:** a confirmed booking triggers one notification within 30 minutes of its start.
- **Codes:** 4-character hex codes (e.g. `A13F`), unique, auto-generated; falls back to 6 characters on repeated collisions.
- **Workflow:** student books → `pending` → staff **Approve** (`confirmed`) or **Reject** (`cancelled`) → **Check in** → **Mark complete**, or **No-show**. Rescheduling returns a booking to `pending`.

## Roles

| Role | Can do |
|---|---|
| student | book, view/cancel/reschedule own reservations, notifications |
| staff | everything staff-facing: KPIs, reservation table and actions, live monitor, release unclaimed slots |
| admin | staff abilities plus resources, users/roles, rules, reports, activity logs |
| viewer | read-only: live availability, inventory, usage report |

## API overview (all under `/api`)

`POST /auth/register|login` · `GET /auth/me` · `GET /resources`, `GET /resources/availability` · `POST|PUT|DELETE /resources` (admin) · `GET /reservations/mine` · `POST /reservations` · `PATCH /reservations/:id/reschedule|cancel|status` · `GET /reservations`, `/reservations/stats`, `POST /reservations/release` (staff) · `GET /notifications` · `GET|PUT /settings` · `GET /reports/summary` · `GET|POST|PATCH /users` (admin) · `GET /logs` (admin)

## Notes and decisions

- Added a `reminded` flag to `Reservation` (internal) so reminders are sent once; added `unique` to `Resource.name`.
- The seed creates 4 study rooms plus 3 quiet tables so all three resource types have data.
- Times are handled in the server's timezone (`TZ=Asia/Manila` by default).
- Overlap checks run before insert but are not wrapped in a DB transaction. For very high traffic, use a MongoDB replica set with transactions or a unique slot-key index.
- This build was written without a running install in the authoring environment, so run `npm install` and a quick smoke test (seed, sign in as each role) before relying on it.
