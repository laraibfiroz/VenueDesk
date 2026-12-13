# VENUEDESK — COMPLETE BUILD SPECIFICATION

> Paste this whole document into your coding assistant (or save it in the project as `docs/SPEC.md` and tell the assistant: "Read docs/SPEC.md fully, then build the project it describes, phase by phase, exactly as specified.")

---

## 0. READ THIS FIRST (instructions to the builder)

You are building **VenueDesk**, a complete, working, end-to-end MERN-stack web application, from an empty folder (or the partial scaffold described in section 2) to a finished, tested, runnable project. Everything you need to decide is specified below. Where this document is silent, choose the simplest, most conventional option and keep it consistent.

**This project is an individual technical assessment for a Software Developer Intern role.** The applicant must be able to explain every file. Therefore:

1. **Write simple, readable code.** Plain JavaScript (ES modules), no TypeScript, no clever one-liners, no unnecessary abstractions. Short comments that explain *why*, not tool names. Meaningful names.
2. **Build in the phases of section 14, in order.** After each phase, run the code and verify it works (start the server, call the endpoints, run the tests) before starting the next phase. Commit to Git at the end of each phase on the `main` branch with a clear message.
3. **Never fabricate results.** Do not claim a test passed unless you ran it. Do not invent screenshots, logs or deployment URLs. If something fails, show the real error and fix it.
4. **Do not write any section about any AI development tool** (no "AI usage journal", no tool names in code, comments, UI or docs). That documentation is written separately by the applicant.
5. **Never commit secrets.** `.env` files stay out of Git. Only `.env.example` (placeholders) is committed.
6. Every import must point to a file that exists; every package you import must be in `package.json`; every environment variable you read must be in `.env.example` and validated at startup.
7. All npm scripts and commands must work in **Windows 11 PowerShell** (no `&&` chaining, no Unix-only syntax, no inline `VAR=value command`).

---

## 1. PRODUCT OVERVIEW

**Name:** VenueDesk
**One line:** A web app where student-club organisers request campus venues and equipment for a time slot, and a coordinator approves or rejects each request, while the system automatically blocks double-bookings and equipment shortages.

**The real problem.** Venue bookings on campuses are usually arranged through chat messages, paper forms or a shared spreadsheet. The results: two events booked into the same hall, repeated "is the seminar hall free on Friday?" messages, and a projector that turns out to be taken on the day of the event.

**Users and roles**

| Role | Who | Can do |
|---|---|---|
| `member` | Club organiser / student (default for everyone who registers) | Browse venues and equipment, see availability, request bookings, view and cancel their own bookings |
| `coordinator` | Staff member or student officer who owns the venues | Everything a member can, plus: see all bookings, approve / reject / cancel any booking, create / edit / deactivate venues and equipment |

**Goals:** realistic workflow, correct conflict detection, clean API, clean UI, thorough tests.
**Non-goals (do NOT build):** email/SMS notifications, recurring bookings, payments, file uploads, multi-campus/multi-tenant, real-time sockets, social login, password reset, calendar export, user-management screens.

---

## 2. ENVIRONMENT AND CONSTRAINTS

- **OS:** Windows 11, VS Code, Windows PowerShell. Project folder: `C:\dev\venuedesk`.
- **Node.js:** 24 LTS (current Vite and Vitest require Node 22.12 or newer). npm 10+.
- **Database:** MongoDB Atlas **Free cluster** (replica set, so multi-document transactions are available). Database name: `venuedesk`. No paid services, no paid APIs, no external network calls from the app other than MongoDB.
- **Git:** repository on branch `main`. Commit early and often (a code-intelligence tool the applicant uses only reads the `main` branch).
- **Possible existing state.** The folder may already contain: `.gitignore`, `README.md`, `server/package.json` (with `"type": "module"`, dependencies `mongoose` and `dotenv`, script `db:check`), `server/scripts/check-db.js`, `server/.env.example`, a secret `server/.env`, and one commit on `main`. If present, **keep and extend them; do not re-initialise or overwrite**. Never print or commit `server/.env`.
- **Ports:** API `5000`, client dev server `5173`. The client calls the API through a Vite dev proxy (`/api` → `http://localhost:5000`), so there is no CORS problem in development.

---

## 3. TECH STACK

Use the **latest stable** versions at build time; versions below were verified as current on 13 Dec 2026. Commit the lockfiles.

| Layer | Package(s) | Purpose |
|---|---|---|
| Runtime | Node.js 24 LTS | Runs the server |
| Server framework | `express` 5.x | HTTP API. Express 5 forwards errors from async handlers automatically, so no `asyncHandler` wrapper is needed |
| Database | MongoDB Atlas + `mongoose` 9.x | Storage and schemas |
| Validation | `zod` 4.x | Request validation (server) |
| Auth | `jsonwebtoken` 9.x, `bcryptjs` 3.x | JWT tokens; pure-JS password hashing (no native build problems on Windows) |
| Security | `helmet`, `cors`, `express-rate-limit` 8.x | Headers, CORS, rate limits |
| Dates | `luxon` 3.x | Time-zone-safe conversion between campus-local time and UTC |
| Config | `dotenv` 18.x | Load `.env` |
| Logging | `morgan` (dev only) | Request logs |
| Server tests | `vitest` 5.x, `supertest`, `mongodb-memory-server` 12.x | Unit + integration tests (use `MongoMemoryReplSet` so transactions work) |
| Client | `react` 19.x, `react-dom`, `vite` 8.x, `@vitejs/plugin-react` | UI (plain JavaScript / JSX) |
| Routing | `react-router-dom` **7.x** (library mode: `BrowserRouter`, `Routes`, `Route`, `Navigate`) | Pages |
| HTTP client | `axios` | API calls with interceptors |
| Icons / fonts | `lucide-react`, `@fontsource/inter` (self-hosted, no CDN) | Icons and typography |
| Client tests | `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | Component tests |
| Dev tool | `concurrently` (root) | Run client + server with one command |

**Express 5 gotchas you must respect:** `req.query` is read-only (never assign to it; store parsed query in `req.validated.query`); wildcard routes use `/{*splat}`; remove any Express 4 habits.
**No UI frameworks** (no Tailwind/Bootstrap/MUI): hand-written CSS with design tokens (section 10.8).

---

## 4. REPOSITORY STRUCTURE

```
venuedesk/
├─ package.json                 root scripts only (see section 5.2)
├─ .gitignore
├─ README.md                    skeleton only (section 15)
├─ docs/
│  ├─ SPEC.md                   (this document, optional)
│  └─ manual-test-plan.md       table from section 13.3 (results left blank)
├─ server/
│  ├─ package.json              "type": "module"
│  ├─ .env.example
│  ├─ scripts/
│  │  ├─ check-db.js            (may already exist)
│  │  ├─ seed.js
│  │  └─ make-coordinator.js
│  ├─ src/
│  │  ├─ server.js              loads env, connects DB, starts listening, graceful shutdown
│  │  ├─ app.js                 builds the Express app (no listen) so tests can import it
│  │  ├─ config/
│  │  │  ├─ env.js              validates process.env with zod; exports a frozen config object
│  │  │  └─ db.js               connectDb(), disconnectDb()
│  │  ├─ models/                User.js, Venue.js, Equipment.js, Booking.js
│  │  ├─ routes/                index.js, auth.routes.js, config.routes.js, venue.routes.js,
│  │  │                         equipment.routes.js, booking.routes.js, dashboard.routes.js, health.routes.js
│  │  ├─ controllers/           auth, venue, equipment, booking, dashboard controllers
│  │  ├─ services/              booking.service.js, availability.service.js, dashboard.service.js
│  │  ├─ middleware/            authenticate.js, authorize.js, validate.js, rateLimiters.js,
│  │  │                         notFound.js, errorHandler.js
│  │  ├─ validators/            auth.schema.js, venue.schema.js, equipment.schema.js, booking.schema.js, common.schema.js
│  │  └─ utils/                 AppError.js, time.js, overlap.js, pagination.js, escapeRegex.js
│  └─ tests/
│     ├─ setup/                 db.js (in-memory replica set helpers), factories.js
│     ├─ unit/                  overlap.test.js, time.test.js, validators.test.js
│     └─ integration/           auth.test.js, venues.test.js, equipment.test.js, bookings.test.js,
│                               approval.test.js, dashboard.test.js, health.test.js
└─ client/
   ├─ package.json, vite.config.js (proxy + vitest config), index.html
   └─ src/
      ├─ main.jsx, App.jsx, styles/ (tokens.css, base.css, components.css, layout.css)
      ├─ api/                   http.js (axios instance), auth.js, venues.js, equipment.js, bookings.js, dashboard.js, config.js
      ├─ context/               AuthContext.jsx, ToastContext.jsx, ConfigContext.jsx
      ├─ hooks/                 useFetch.js, useDebounce.js
      ├─ utils/                 format.js, validators.js, time.js
      ├─ components/
      │  ├─ layout/             AppShell.jsx, Sidebar.jsx, Topbar.jsx
      │  ├─ common/             ProtectedRoute.jsx, RoleRoute.jsx, StatusBadge.jsx, Spinner.jsx, EmptyState.jsx,
      │  │                      ErrorState.jsx, ConfirmDialog.jsx, Pagination.jsx, FormField.jsx, Alert.jsx, PageHeader.jsx
      │  ├─ venues/             VenueCard.jsx, VenueForm.jsx, DayTimeline.jsx
      │  ├─ equipment/          EquipmentForm.jsx, EquipmentPicker.jsx
      │  └─ bookings/           BookingForm.jsx, BookingRow.jsx, BookingFilters.jsx, RejectDialog.jsx
      ├─ pages/                 LoginPage, RegisterPage, DashboardPage, VenuesPage, VenueDetailPage, NewBookingPage,
      │                         MyBookingsPage, BookingDetailPage, CoordinatorQueuePage, ManageVenuesPage,
      │                         ManageEquipmentPage, NotFoundPage (.jsx)
      └─ tests/                 ProtectedRoute.test.jsx, StatusBadge.test.jsx, BookingForm.test.jsx, DayTimeline.test.jsx, LoginPage.test.jsx
```

---

## 5. CONFIGURATION AND SCRIPTS

### 5.1 `server/.env.example` (commit this; `server/.env` is secret)

| Variable | Example / default | Rule |
|---|---|---|
| `NODE_ENV` | `development` | one of development, test, production |
| `PORT` | `5000` | integer |
| `MONGODB_URI` | `mongodb+srv://<db_username>:<db_password>@<cluster-host>/venuedesk?retryWrites=true&w=majority` | required |
| `JWT_SECRET` | `change-me-to-a-long-random-string-of-at-least-32-characters` | required, at least 32 chars; app refuses to start otherwise |
| `JWT_EXPIRES_IN` | `1d` | token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | allowed CORS origin |
| `APP_TIMEZONE` | `Asia/Kolkata` | IANA zone; all venue hours and booking times are in this zone |
| `MAX_BOOKING_HOURS` | `8` | max booking length |
| `MIN_LEAD_MINUTES` | `30` | a booking must start at least this many minutes from now |
| `MAX_ADVANCE_DAYS` | `60` | a booking may be requested at most this many days ahead |

`config/env.js` validates all of these with zod and exits with a readable message if one is missing or invalid.

### 5.2 npm scripts

**Root `package.json`** (devDependency `concurrently`):
`install:all` (installs root, server, client), `dev` (runs server and client together), `seed`, `test` (server then client), `build` (client build), `check:db`.

**Server:** `dev` (`node --watch src/server.js`), `start`, `seed`, `make-coordinator`, `db:check`, `test`, `test:watch`.
**Client:** `dev`, `build`, `preview`, `test`.

---

## 6. DOMAIN RULES (the heart of the project)

### 6.1 Time handling

- Everything is **campus-local time** in `APP_TIMEZONE` from the user's point of view. The database stores instants as **UTC `Date`** objects (`startAt`, `endAt`).
- The API **accepts** local `date` (`YYYY-MM-DD`), `startTime`, `endTime` (`HH:mm`, 24-hour) and converts to UTC using Luxon.
- The API **returns** both: `startAt` / `endAt` (ISO UTC strings) and the local `date`, `startTime`, `endTime` (computed, not stored).
- All times are on a **30-minute grid**: minutes must be `00` or `30`. Venue open/close times too.
- A booking must **not cross midnight**: start and end are on the same local date, `endTime > startTime`.
- Venue hours: `openTime <= startTime` and `endTime <= closeTime`.
- Duration: at least 30 minutes, at most `MAX_BOOKING_HOURS`.
- Start must be at least `MIN_LEAD_MINUTES` from now and at most `MAX_ADVANCE_DAYS` days ahead.

### 6.2 Booking status state machine

```
pending ──approve──▶ approved ──cancel──▶ cancelled
   │                                         ▲
   ├──reject──▶ rejected                     │
   └──────────────cancel─────────────────────┘
```

Allowed transitions only: `pending→approved`, `pending→rejected`, `pending→cancelled`, `approved→cancelled`. Everything else returns **409 `INVALID_STATUS_TRANSITION`**. `rejected` and `cancelled` are final.

Who may do what:
- **approve / reject:** coordinator only. Reject requires a note (3–300 chars). Approve may include a note.
- **cancel:** the booking's owner (pending or approved, and only while `startAt` is in the future), or a coordinator (any pending/approved booking; a note of 3–300 chars is required when a coordinator cancels someone else's booking).
- Approve is refused if `startAt` is already in the past, or if the venue is now inactive.

### 6.3 Venue conflict rule

Two time ranges overlap **if and only if** `aStart < bEnd` **and** `aEnd > bStart`. Ranges that merely touch do **not** overlap (10:00–12:00 and 12:00–14:00 can both be approved).

Only bookings with status **`approved`** block a venue. Pending requests never block each other.

Verified examples (existing approved booking is 10:00–12:00):

| New request | Conflict? |
|---|---|
| 12:00–14:00 (touches end) | No |
| 09:00–10:00 (touches start) | No |
| 11:00–13:00 (partial) | Yes |
| 09:30–10:30 (partial) | Yes |
| 10:30–11:30 (inside) | Yes |
| 08:00–14:00 (contains it) | Yes |
| 10:00–12:00 (identical) | Yes |

### 6.4 Equipment availability rule (peak concurrent usage)

Equipment is shared across the whole campus (not per venue). For a requested window `[s, e)` and equipment `E` with `totalQuantity = T`:

1. Take all **approved** bookings that overlap the window and contain `E`.
2. Clip each to the window and build events: `(start, +qty)` and `(end, −qty)`.
3. Sort events by time; at the same instant process **ends (negative) before starts (positive)**.
4. Sweep and track the running total; the maximum running total is the **peak usage**.
5. The request is allowed only if `peak + requestedQty <= T`. Available quantity for display = `T − peak`.

Do **not** simply add up all overlapping quantities: that wrongly rejects requests when existing bookings don't overlap each other.

Verified examples:
- Stock 3. Approved: A 10:00–11:00 ×2, B 13:00–14:00 ×2, C 10:30–12:00 ×1. Window 10:00–14:00 → peak **3**. Window 11:00–13:00 → peak **1** (so requesting ×2 is allowed, ×3 is not).
- Stock 4. Approved: A 10:00–11:00 ×2, B 13:00–14:00 ×2. Window 10:00–14:00 → simple sum would be 4, correct peak is **2**; requesting ×2 is allowed.
- Back-to-back: 10:00–11:00 ×2 and 11:00–12:00 ×2, window 10:00–12:00 → peak **2**.

Implement `overlaps(aStart, aEnd, bStart, bEnd)` and `peakUsage(bookings, windowStart, windowEnd)` as **pure functions in `utils/overlap.js`** (no database), and unit-test them with the examples above.

### 6.5 Concurrency safety for approvals

Approval runs inside a **MongoDB transaction** (`session.withTransaction`):
1. Re-load the booking inside the session; verify status is `pending`.
2. Re-run the venue conflict check and equipment peak check against approved bookings **excluding this booking**.
3. If a check fails, throw a 409 (`BOOKING_OVERLAP` or `EQUIPMENT_UNAVAILABLE`); the transaction aborts.
4. Otherwise `$inc` the `bookingVersion` field on the **venue document** and on each **equipment document** involved (this makes two concurrent approvals for the same venue or equipment write-conflict, so one is retried and then fails the re-check), and set the booking to `approved` with `decidedBy`, `decidedAt`, `decisionNote`.

Creating a *pending* booking does not need a transaction, but it **fails fast** with the same two 409 checks against currently approved bookings.

---

## 7. DATA MODEL (Mongoose)

All schemas use `timestamps: true`. `toJSON` transform: expose `id` (string) instead of `_id`, remove `__v`, and never expose `passwordHash`.

### 7.1 `users`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trimmed, 2–60 |
| `email` | String | required, lowercase, trimmed, valid email, max 254, **unique index** |
| `passwordHash` | String | required, `select: false` |
| `role` | String | enum `member`, `coordinator`; default `member` |

### 7.2 `venues`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, 2–80, **unique index** (case-insensitive collation `{ locale: 'en', strength: 2 }`) |
| `description` | String | optional, max 500 |
| `location` | String | required, 2–120 (e.g. "Block A, Ground Floor") |
| `capacity` | Number | integer 1–5000 |
| `facilities` | [String] | max 20 items, each 1–40 chars |
| `openTime` | String | `HH:mm` on 30-min grid, default `08:00` |
| `closeTime` | String | `HH:mm` on 30-min grid, default `20:00`, must be later than `openTime` |
| `isActive` | Boolean | default `true` |
| `bookingVersion` | Number | default `0` (used by the approval transaction, never shown in UI) |

### 7.3 `equipment`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, 2–60, unique (case-insensitive) |
| `description` | String | optional, max 300 |
| `totalQuantity` | Number | integer 0–1000 |
| `isActive` | Boolean | default `true` |
| `bookingVersion` | Number | default `0` |

### 7.4 `bookings`

| Field | Type | Rules |
|---|---|---|
| `venue` | ObjectId → Venue | required |
| `requestedBy` | ObjectId → User | required |
| `title` | String | required, 3–100 |
| `purpose` | String | optional, max 500 |
| `attendees` | Number | integer, 1 up to the venue capacity |
| `startAt`, `endAt` | Date (UTC) | required; `endAt > startAt` |
| `equipment` | [{ `item`: ObjectId → Equipment, `quantity`: Number }] | max 10 lines; quantity integer 1–100; no duplicate `item` in one booking |
| `status` | String | enum `pending`, `approved`, `rejected`, `cancelled`; default `pending` |
| `decisionNote` | String | optional, max 300 |
| `decidedBy` | ObjectId → User | set on any status change |
| `decidedAt` | Date | set on any status change |

Virtuals/derived output: `date`, `startTime`, `endTime` (local), populated `venue` summary `{id, name, location}`, `requestedBy` summary `{id, name, email}` (email only visible to coordinators), `equipment[].item` summary `{id, name}`.

**Indexes**
- `venues`: unique `name` (collation above).
- `equipment`: unique `name`.
- `bookings`: `{ venue: 1, status: 1, startAt: 1, endAt: 1 }` (conflict queries), `{ requestedBy: 1, createdAt: -1 }` (my bookings), `{ status: 1, startAt: 1 }` (queue and dashboard).
- `users`: unique `email`.

---

## 8. API SPECIFICATION

### 8.1 Conventions

- Base path `/api`, JSON only (`Content-Type: application/json`), body limit 100 kb.
- Auth: header `Authorization: Bearer <jwt>`. Routes marked **public** need no token; all others require one.
- Success: `{ "data": <object or array> }`. Lists: `{ "data": [...], "pagination": { "page", "limit", "total", "totalPages" } }`.
- Errors (always this shape): `{ "error": { "code": "STRING", "message": "Human readable", "details": <optional> } }`.
- IDs are 24-hex strings. An invalid id in a path returns **400 `VALIDATION_ERROR`**; a valid but unknown id returns **404 `NOT_FOUND`**.
- Pagination query: `page` (default 1), `limit` (default 10, max 50).

**Error codes**

| HTTP | `code` | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Bad input. `details`: `[{ "field": "startTime", "message": "..." }]` |
| 401 | `UNAUTHENTICATED` | Missing/invalid/expired token, wrong credentials |
| 403 | `FORBIDDEN` | Wrong role or not allowed |
| 404 | `NOT_FOUND` | Missing resource, or a booking the member does not own |
| 409 | `DUPLICATE_VALUE` | Unique field already exists |
| 409 | `BOOKING_OVERLAP` | `details.conflicts: [{ id, title, date, startTime, endTime }]` |
| 409 | `EQUIPMENT_UNAVAILABLE` | `details.items: [{ equipmentId, name, requested, available }]` |
| 409 | `INVALID_STATUS_TRANSITION` | Not allowed from the current status |
| 409 | `VENUE_INACTIVE` | Booking into an inactive venue |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected. No stack trace in production |

### 8.2 Endpoints

#### Public / system
| Method & path | Purpose | Response |
|---|---|---|
| `GET /api/health` (public) | Liveness + DB state | `200 { data: { status: "ok", database: "connected", uptimeSeconds } }` (`database: "disconnected"` with status 503 when Mongoose is not connected) |
| `GET /api/config` (public) | Settings the client needs | `200 { data: { timezone, slotMinutes: 30, maxBookingHours, minLeadMinutes, maxAdvanceDays } }` |

#### Auth
| Method & path | Body | Rules | Success | Errors |
|---|---|---|---|---|
| `POST /api/auth/register` (public) | `name, email, password` | name 2–60; valid email; password 8–72 chars with at least one letter and one digit | `201 { data: { user, token } }` (role always `member`) | 400, 409 `DUPLICATE_VALUE` |
| `POST /api/auth/login` (public) | `email, password` | both required | `200 { data: { user, token } }` | 400, 401 (generic message "Invalid email or password") |
| `GET /api/auth/me` | – | – | `200 { data: { user } }` | 401 |

JWT payload `{ sub: userId, role }`, signed with `JWT_SECRET`, expiry `JWT_EXPIRES_IN`. `authenticate` middleware verifies the token, then **loads the user from the database** (so deleted users and role changes take effect immediately) and sets `req.user`.

#### Venues
| Method & path | Who | Notes |
|---|---|---|
| `GET /api/venues` | any | Query: `search` (name/location, escaped regex, case-insensitive), `minCapacity`, `includeInactive=true` (**coordinator only**, otherwise ignored), sorted by name. Returns all matches (no pagination, small list) |
| `GET /api/venues/:id` | any | Inactive venues visible to coordinators only (404 for members) |
| `POST /api/venues` | coordinator | Body: `name, description?, location, capacity, facilities?, openTime?, closeTime?`. `201`. 409 on duplicate name |
| `PUT /api/venues/:id` | coordinator | Full update of editable fields incl. `isActive` |
| `DELETE /api/venues/:id` | coordinator | **Soft delete**: sets `isActive=false`, returns `200` with the venue. Existing bookings are untouched |
| `GET /api/venues/:id/availability?date=YYYY-MM-DD` | any | Returns `{ venue: {id,name,openTime,closeTime,capacity}, date, approved: [{id,title,startTime,endTime}], myPending: [{id,title,startTime,endTime}], freeSlots: [{startTime,endTime}] }`. `freeSlots` = gaps between approved bookings inside open hours (merged, 30-min grid). Past dates allowed |

#### Equipment
| Method & path | Who | Notes |
|---|---|---|
| `GET /api/equipment/availability?date=&startTime=&endTime=` | any | **Declare before `/:id`.** For each active item: `{ id, name, total, inUse, available }` using the peak-usage rule for that window |
| `GET /api/equipment` | any | Active items (coordinator may pass `includeInactive=true`), sorted by name |
| `POST /api/equipment` | coordinator | `name, description?, totalQuantity` → `201` |
| `PUT /api/equipment/:id` | coordinator | Full update incl. `isActive` |
| `DELETE /api/equipment/:id` | coordinator | Soft delete |

#### Bookings
| Method & path | Who | Notes |
|---|---|---|
| `POST /api/bookings` | any | Body: `venueId, title, purpose?, attendees, date, startTime, endTime, equipment: [{ equipmentId, quantity }]`. Validation order: (1) zod shape; (2) end after start, duration limits, 30-min grid; (3) venue exists (404) and is active (409 `VENUE_INACTIVE`); (4) attendees ≤ capacity; (5) within venue open hours; (6) lead time and max-advance limits; (7) each equipment exists, is active, quantity ≤ total; (8) approved-booking overlap → 409 `BOOKING_OVERLAP`; (9) equipment peak check → 409 `EQUIPMENT_UNAVAILABLE`. Saves with status `pending`. `201 { data: booking }` |
| `GET /api/bookings` | any | Members: only their own. Coordinators: all (or only theirs with `mine=true`). Query: `status`, `venueId`, `dateFrom`, `dateTo` (local dates, inclusive), `search` (title), `sort` (`createdAt`, `-createdAt` default, `startAt`, `-startAt`), `page`, `limit`. Populated as in section 7.4 |
| `GET /api/bookings/:id` | owner or coordinator | Members requesting someone else's booking get **404** |
| `PATCH /api/bookings/:id/approve` | coordinator | Body: `{ note? }`. Transaction as in 6.5. `200 { data: booking }` |
| `PATCH /api/bookings/:id/reject` | coordinator | Body: `{ note }` required 3–300 |
| `PATCH /api/bookings/:id/cancel` | owner or coordinator | Body: `{ note? }` (required for a coordinator cancelling someone else's) |

#### Dashboard
`GET /api/dashboard/summary` (any role):
- Member → `{ role: "member", counts: { pending, approved, rejected, cancelled }, upcoming: [next 5 own approved bookings with startAt ≥ now] }`
- Coordinator → `{ role: "coordinator", pendingCount, statusCounts: {…}, today: [approved bookings today], venueUsage: [{ venueId, name, bookings, hours }] }` where `venueUsage` is a **MongoDB aggregation** (`$match` approved bookings starting in the next 30 days, `$group` by venue summing count and duration in hours, `$lookup` venue name, `$sort` by hours desc, top 5).

---

## 9. BACKEND IMPLEMENTATION NOTES

**Middleware order in `app.js`:** `helmet` → `cors({ origin: CLIENT_URL })` → `express.json({ limit: '100kb' })` → `morgan('dev')` (not in test) → global rate limiter (300 requests / 15 min / IP) → routes under `/api` (auth routes additionally limited to 20 / 15 min / IP) → `notFound` (404 JSON) → `errorHandler`. Rate limiting is disabled when `NODE_ENV=test`.

**`validate(schema, source)` middleware:** parses `req.body`, `req.params` or `req.query` with zod; on failure throws `AppError(400, 'VALIDATION_ERROR', 'Please correct the highlighted fields.', details)`; on success stores the parsed value in `req.validated.body|params|query`. Never overwrite `req.query`.

**`AppError(status, code, message, details)`** is the only error class thrown deliberately. `errorHandler` converts: `AppError` → its status/code; Mongoose `ValidationError` → 400; Mongoose `CastError` → 400; Mongo duplicate key (code 11000) → 409 `DUPLICATE_VALUE`; JWT errors → 401; everything else → 500 `INTERNAL_ERROR` (log it; hide details in production).

**Controllers** are thin (read `req.validated`, call a service or model, send the response). **Services** (`booking.service.js`, `availability.service.js`) hold the business rules and call the pure functions in `utils/`. **Models** hold schema rules only.

**Security checklist:** passwords hashed with bcryptjs (cost 10) and never returned; login does not reveal whether the email exists; search strings are regex-escaped; request bodies are validated with strict zod schemas (unknown keys stripped); no user-supplied object is ever passed directly into a Mongo query; CORS limited to `CLIENT_URL`.

**Server startup (`server.js`):** import config (fails fast) → `connectDb()` (`serverSelectionTimeoutMS: 10000`) → `app.listen(PORT)` → log one line with the URL. On `SIGINT`/`SIGTERM`: close the HTTP server, disconnect Mongoose, exit 0.

**`scripts/make-coordinator.js`:** `npm run make-coordinator -- someone@example.com` promotes an existing user to `coordinator` (prints a clear message if the user does not exist). Registration can never create a coordinator.

**Optional:** when `NODE_ENV=production` and `client/dist` exists, serve it statically and return `index.html` for non-API routes (use the Express 5 wildcard `/{*splat}`).

---

## 10. FRONTEND SPECIFICATION

### 10.1 Routing

| Path | Page | Access |
|---|---|---|
| `/login`, `/register` | LoginPage, RegisterPage | public (redirect to `/` if already logged in) |
| `/` | DashboardPage | any logged-in user |
| `/venues` | VenuesPage | any |
| `/venues/:id` | VenueDetailPage (availability) | any |
| `/book` | NewBookingPage (query params `venueId`, `date`, `startTime`, `endTime` pre-fill the form) | any |
| `/my-bookings` | MyBookingsPage | any |
| `/bookings/:id` | BookingDetailPage | owner or coordinator |
| `/coordinator/queue` | CoordinatorQueuePage | coordinator (`RoleRoute`) |
| `/coordinator/venues` | ManageVenuesPage | coordinator |
| `/coordinator/equipment` | ManageEquipmentPage | coordinator |
| `*` | NotFoundPage | – |

`ProtectedRoute` redirects anonymous users to `/login` (remembering where they wanted to go). `RoleRoute` shows a friendly "You do not have access" page for the wrong role.

### 10.2 Shell and navigation
- Desktop (≥ 900 px): fixed left **sidebar** (240 px) with the logo "VenueDesk", links (Dashboard, Venues, New booking, My bookings; for coordinators a "Coordinator" group: Booking queue with a pending-count badge, Manage venues, Manage equipment), and at the bottom the user's name, role and a Log out button. Main area has a top bar with the page title.
- Mobile (< 900 px): sidebar becomes a slide-in drawer opened by a menu button in the top bar; focus is trapped while open and Esc closes it.
- A "Skip to main content" link is the first focusable element.

### 10.3 State and data fetching
- `AuthContext`: `{ user, token, loading, login, register, logout }`. The token is stored in `localStorage` under `venuedesk_token`. On app start, if a token exists call `GET /api/auth/me`; while that runs show a full-page spinner. (Document in the README that localStorage tokens are exposed to XSS and that httpOnly cookies are a future improvement.)
- `ConfigContext`: loads `GET /api/config` once.
- `ToastContext`: `showToast({ type: 'success'|'error'|'info', message })`, stacked bottom-right, `role="status"`/`aria-live="polite"`, success auto-dismisses after 5 s, errors after 8 s, always closable.
- `useFetch(asyncFn, deps)` returns `{ data, loading, error, refetch }`, ignores stale responses (AbortController).
- `api/http.js`: axios instance with `baseURL: '/api'`; request interceptor adds the bearer token; response interceptor converts failures into `{ status, code, message, details }` objects, and on a 401 from any call except login/register clears the token and redirects to `/login`.

### 10.4 Pages in detail

1. **LoginPage:** email + password, "Log in" button (disabled + spinner while submitting), error alert for wrong credentials, link to register. In development builds only, show a small "Demo accounts" box listing the seeded logins (section 12) with a "Fill in" button.
2. **RegisterPage:** name, email, password, confirm password; inline validation; on success logs in and goes to `/`.
3. **DashboardPage:** greeting with the user's first name. *Member:* four status tiles (Pending, Approved, Rejected, Cancelled) linking to My bookings filtered by status; "Your upcoming bookings" list (max 5); primary button "New booking". *Coordinator:* tile "Pending requests" (links to the queue, highlighted when > 0), "Today's approved bookings" list, "Venue usage — next 30 days" horizontal CSS bars (hours per venue), quick links.
4. **VenuesPage:** page header, search box (debounced 300 ms), minimum-capacity number input, (coordinator) "Show inactive" checkbox. Grid of `VenueCard`s: name, location, capacity chip, facility chips, "Open 08:00–20:00", buttons "Check availability" (→ `/venues/:id`) and "Book" (→ `/book?venueId=`). Loading skeleton, empty state ("No venues match your search"), error state with Retry.
5. **VenueDetailPage:** venue facts; date input (default today, stored in the URL as `?date=`); `DayTimeline`; below it a "Booked today" list (time range + title) and "Free slots" chips; clicking a free slot goes to `/book?venueId=&date=&startTime=&endTime=` pre-filled.
6. **NewBookingPage:** `BookingForm` fields: venue (select of active venues), date (min = today, max = today + max-advance days), start time and end time (selects offering 30-minute steps inside the chosen venue's hours; end options only after start), title, purpose (textarea, counter), attendees (number; shows "Capacity: N"), equipment picker. Behaviour: whenever venue/date/start/end are all set, call the venue availability endpoint and show a live inline note — green "This slot is free" or amber "Overlaps an approved booking: *Title* 10:00–12:00" — and call `/equipment/availability` to show remaining quantity for each item (the quantity stepper cannot exceed `available`). Submit → success toast "Request sent for approval" and redirect to `/my-bookings`. Server 409 errors appear in an alert above the form with the conflict details; 400 field errors are mapped onto the matching fields.
7. **MyBookingsPage:** status tabs (All, Pending, Approved, Rejected, Cancelled), title search, pagination (10 per page). Each `BookingRow`: title, venue, local date + time range, `StatusBadge`, equipment chips, decision note (if any), actions: View, Cancel (only when allowed → `ConfirmDialog`). Loading, empty ("No bookings yet" + "New booking" button), error states.
8. **BookingDetailPage:** every field of the booking, requester, decision info, equipment table; actions by role/status (owner: Cancel; coordinator: Approve / Reject / Cancel).
9. **CoordinatorQueuePage:** filters (status, default `pending`; venue; date range; search), sort oldest-first by default. Desktop: table (Title, Requester name + email, Venue, Date & time, Attendees, Equipment, Actions). Mobile: stacked cards. **Approve** → `ConfirmDialog`; **Reject** → `RejectDialog` with a required note textarea. If the server answers 409 (`BOOKING_OVERLAP` / `EQUIPMENT_UNAVAILABLE`), show an error toast and an inline red message on that row explaining the conflict, then refetch. The sidebar pending badge updates after every action.
10. **ManageVenuesPage:** table of all venues (including inactive, greyed) with Edit and Deactivate/Reactivate (with confirm); "Add venue" button; `VenueForm` in a modal dialog (name, location, capacity, description, facilities as comma-separated input turned into chips, open time, close time).
11. **ManageEquipmentPage:** same pattern for equipment (name, description, total quantity, active).
12. **NotFoundPage:** friendly message and link home.

### 10.5 Key components

- **`DayTimeline`** (props: `openTime`, `closeTime`, `approved`, `myPending`, `onSelectFreeSlot`). Horizontal axis from open to close in 30-minute columns (CSS grid), hour labels above. Approved bookings are filled teal bars with the title truncated (full text in `title`/tooltip and `aria-label`); the user's own pending requests are hatched (striped) bars with a "Pending" label; free time is plain. It sits in a container with `overflow-x: auto` and a minimum inner width of 640 px. A visually-hidden list repeats the same information for screen readers. Includes a legend.
- **`StatusBadge`**: coloured pill **with text** (never colour alone) for pending, approved, rejected, cancelled.
- **`ConfirmDialog` / `RejectDialog` / forms in modals:** use the native `<dialog>` element with `showModal()`, return focus to the trigger, close on Esc, and disable buttons while a request is in flight.
- **`FormField`**: label, control, hint, error text; wires `htmlFor`, `aria-invalid`, `aria-describedby`.
- **`Pagination`**, **`EmptyState`**, **`ErrorState`** (message + Retry), **`Spinner`**, **`Alert`**, **`PageHeader`**.
- **`EquipmentPicker`**: list of active equipment with name, "n available" for the chosen window, and a −/+ stepper (min 0, max available); only items with quantity > 0 are submitted.

### 10.6 Forms and validation
Mirror the server rules in `utils/validators.js` (plain functions returning `{ field: message }`): required fields, length limits, attendees integer ≥ 1 and ≤ capacity, end after start, date within range. Validate on blur and on submit; focus the first invalid field on a failed submit. The server remains the source of truth.

### 10.7 Required UI states
Every page that loads data has: **loading** (spinner or skeleton), **empty**, **error with retry**, and **success** states. Every mutation shows a toast and disables its button while pending.

### 10.8 Design system (hand-written CSS with variables in `tokens.css`)

Feel: calm, utilitarian operations tool. Cool slate neutrals, teal primary, generous whitespace, no gradients, no decorative animation (respect `prefers-reduced-motion`).

| Token | Value |
|---|---|
| `--color-bg` | `#F4F6F8` |
| `--color-surface` | `#FFFFFF` |
| `--color-text` | `#1F2933` |
| `--color-muted` | `#52606D` |
| `--color-border` | `#D9E2EC` |
| `--color-primary` | `#0F766E` (hover `#115E59`) |
| `--color-primary-soft` | `#CCFBF1` |
| Pending | text `#92400E` on `#FEF3C7` |
| Approved | text `#166534` on `#DCFCE7` |
| Rejected | text `#B91C1C` on `#FEE2E2` |
| Cancelled | text `#52606D` on `#E4E7EB` |
| Danger button | `#B91C1C` |
| Focus ring | 2 px `#0F766E`, 2 px offset |
| Radius | 8 px cards and inputs, 999 px pills |
| Spacing scale | 4, 8, 12, 16, 24, 32, 48 px |

Typography: Inter (self-hosted via `@fontsource/inter`, weights 400/500/600/700), system-ui fallback; base 16 px, line-height 1.5; headings 600. Buttons are at least 44 px tall on touch screens. Breakpoints: 640 px, 900 px, 1200 px; content max-width 1200 px. All text/background pairs must meet WCAG AA contrast.

### 10.9 Accessibility checklist
Semantic landmarks (`header`, `nav`, `main`), skip link, every input labelled, visible focus, keyboard-operable dialogs and drawer, `aria-live` toasts, status never conveyed by colour alone, meaningful `alt`/`aria-label`, correct heading order, form errors announced.

---

## 11. FLOWCHARTS

### 11.1 System architecture
```mermaid
flowchart LR
  U["User in browser"] --> R["React app (Vite)"]
  R -->|"HTTP JSON /api"| E["Express API on Node.js"]
  E --> M["Middleware: helmet, cors, rate limit, auth, validation"]
  M --> C["Controllers"]
  C --> S["Services: conflict and availability rules"]
  S --> D[("MongoDB Atlas via Mongoose")]
  D --> S
  S --> C
  C --> E
  E -->|"JSON response"| R
```

### 11.2 Booking request flow (create)
```mermaid
flowchart TD
  A["Member fills booking form"] --> B["Client validates fields"]
  B -->|"invalid"| B1["Show inline errors"]
  B -->|"valid"| C["POST /api/bookings"]
  C --> D["Server: authenticate, zod validate"]
  D -->|"invalid"| D1["400 VALIDATION_ERROR"]
  D -->|"valid"| E["Load venue; check active, capacity, open hours, lead time"]
  E -->|"rule broken"| E1["400 or 409 VENUE_INACTIVE"]
  E -->|"ok"| F["Check equipment exists and quantity within total"]
  F -->|"too many"| F1["400 VALIDATION_ERROR"]
  F -->|"ok"| G{"Overlaps an approved booking at this venue?"}
  G -->|"yes"| G1["409 BOOKING_OVERLAP"]
  G -->|"no"| H{"Peak equipment usage plus request within stock?"}
  H -->|"no"| H1["409 EQUIPMENT_UNAVAILABLE"]
  H -->|"yes"| I["Save booking as pending"]
  I --> J["201 Created"]
  J --> K["Client shows toast and opens My bookings"]
```

### 11.3 Approval flow (transaction)
```mermaid
flowchart TD
  A["Coordinator clicks Approve"] --> B["PATCH /api/bookings/:id/approve"]
  B --> C["Check role is coordinator"]
  C --> D["Start MongoDB transaction"]
  D --> E{"Booking still pending and start in the future?"}
  E -->|"no"| E1["409 INVALID_STATUS_TRANSITION"]
  E -->|"yes"| F{"Venue overlap with other approved bookings?"}
  F -->|"yes"| F1["Abort, 409 BOOKING_OVERLAP"]
  F -->|"no"| G{"Equipment peak plus request within stock?"}
  G -->|"no"| G1["Abort, 409 EQUIPMENT_UNAVAILABLE"]
  G -->|"yes"| H["Increment bookingVersion on venue and equipment"]
  H --> I["Set status approved, decidedBy, decidedAt, note"]
  I --> J["Commit transaction"]
  J --> K["200 with updated booking"]
```

### 11.4 Status state machine
```mermaid
stateDiagram-v2
  [*] --> pending: member requests
  pending --> approved: coordinator approves
  pending --> rejected: coordinator rejects with note
  pending --> cancelled: owner or coordinator cancels
  approved --> cancelled: owner or coordinator cancels
  rejected --> [*]
  cancelled --> [*]
```

### 11.5 Data model
```mermaid
erDiagram
  USER ||--o{ BOOKING : requests
  VENUE ||--o{ BOOKING : hosts
  BOOKING }o--o{ EQUIPMENT : "uses (embedded lines with quantity)"
  USER {
    ObjectId id
    string name
    string email
    string role
  }
  VENUE {
    ObjectId id
    string name
    number capacity
    string openTime
    string closeTime
    boolean isActive
  }
  EQUIPMENT {
    ObjectId id
    string name
    number totalQuantity
    boolean isActive
  }
  BOOKING {
    ObjectId id
    string title
    number attendees
    date startAt
    date endAt
    string status
  }
```

---

## 12. SEED DATA (`npm run seed`)

`server/scripts/seed.js` empties the four collections and inserts the data below. It refuses to run when `NODE_ENV=production` unless `--force` is passed. All dates are relative to "today" in `APP_TIMEZONE` (`+1 day` = tomorrow). Seeded bookings are inserted directly (bypassing API validation), which is how the "pending request that overlaps a later-approved booking" demo states exist. Print a summary and the demo logins at the end.

**Users** (demo passwords, for local demonstration only)

| Name | Email | Password | Role |
|---|---|---|---|
| Campus Coordinator | `coordinator@venuedesk.test` | `Coordinator123` | coordinator |
| Aarav Sharma | `member@venuedesk.test` | `Member12345` | member |
| Ananya Rao | `ananya@venuedesk.test` | `Member12345` | member |
| Rohan Mehta | `rohan@venuedesk.test` | `Member12345` | member |

**Venues**

| Name | Capacity | Location | Hours | Facilities |
|---|---|---|---|---|
| Seminar Hall | 200 | Block A, Ground Floor | 08:00–20:00 | Projector screen, Sound system, Air conditioning, Stage |
| Computer Lab 1 | 60 | Block C, 1st Floor | 08:00–18:00 | 60 PCs, Projector screen, Air conditioning |
| Computer Lab 2 | 40 | Block C, 2nd Floor | 08:00–18:00 | 40 PCs, Whiteboard |
| Auditorium | 500 | Main Building | 09:00–21:00 | Stage, Sound system, Green room, Air conditioning |
| Meeting Room A | 15 | Admin Block, 1st Floor | 09:00–18:00 | Whiteboard, TV screen |
| Open Air Stage | 300 | Central Lawn | 10:00–18:00 | Stage, Power sockets |
| Old Library Hall *(inactive)* | 80 | Old Block | 09:00–17:00 | Reading tables |

**Equipment:** Projector 4, Wireless Microphone 6, PA Speaker 3, Extension Board 10, Camera Tripod 2, Portable Whiteboard 3.

**Bookings** (day offset, local time)

| # | Venue | Day | Time | Status | By | Title | Equipment | Demo purpose |
|---|---|---|---|---|---|---|---|---|
| 1 | Seminar Hall | +1 | 10:00–13:00 | approved | Aarav | Web Dev Workshop (120 attendees) | Projector ×1, Wireless Microphone ×2 | Existing approved booking |
| 2 | Seminar Hall | +1 | 14:00–16:00 | approved | Ananya | Photography Club Talk (80) | Projector ×1 | Free slot between #1 and #2 is 13:00–14:00 |
| 3 | Seminar Hall | +1 | 11:00–12:30 | pending | Rohan | Debate Rehearsal (40) | – | **Overlaps #1: approving it returns 409 BOOKING_OVERLAP** |
| 4 | Computer Lab 1 | +2 | 09:00–12:00 | approved | Aarav | Hackathon Round 1 (55) | – | |
| 5 | Computer Lab 1 | +2 | 13:00–17:00 | pending | Ananya | Python Bootcamp (50) | Extension Board ×2 | Clean approve demo |
| 6 | Auditorium | +3 | 17:00–20:00 | approved | Rohan | Cultural Night Rehearsal (300) | Projector ×2, PA Speaker ×2, Wireless Microphone ×4 | |
| 7 | Auditorium | +3 | 18:00–19:30 | pending | Aarav | Music Society Jam (60) | PA Speaker ×1 | **Overlaps #6 at the venue** |
| 8 | Seminar Hall | +3 | 17:30–19:00 | approved | Ananya | Quiz Night (100) | Projector ×2 | Together with #6, projector use peaks at 4 of 4 between 17:30 and 19:00 |
| 9 | Computer Lab 1 | +3 | 17:00–18:00 | pending | Rohan | Slides Review (30) | Projector ×1 | **Approving returns 409 EQUIPMENT_UNAVAILABLE** (projector peak in this window is 4 of 4) |
| 10 | Meeting Room A | +1 | 15:00–16:00 | pending | Ananya | Core Team Sync (10) | – | |
| 11 | Seminar Hall | +5 | 09:00–11:00 | rejected | Rohan | Club Fair Setup (50) | – | Note: "Hall reserved for the university exam briefing." |
| 12 | Computer Lab 2 | +4 | 10:00–12:00 | cancelled | Aarav | Workshop (30) | – | |
| 13 | Seminar Hall | −3 | 10:00–12:00 | approved | Aarav | Orientation Session (150) | Projector ×1 | Past booking (history) |
| 14 | Open Air Stage | +6 | 16:00–18:00 | approved | Ananya | Street Play Practice (40) | PA Speaker ×1 | |

Equipment check for #9: during 17:30–18:00 the approved projector use is #6 (×2) plus #8 (×2) = 4 of 4, so one more projector is impossible; the window 17:00–18:00 is inside Computer Lab 1's opening hours.

---

## 13. TESTING

### 13.1 Server (Vitest + Supertest + `MongoMemoryReplSet`)

Integration tests start an in-memory replica set once per file, connect Mongoose to it, clear collections between tests, and import `app` from `src/app.js`. (The first run downloads a MongoDB binary, so internet is needed once.)

**Unit tests (no database)**
- `overlap.test.js`: every row of the 6.3 table; touching ends; identical ranges; the three peak-usage examples of 6.4 (expected peaks 3, 1, 2, 2) and "naive sum vs peak" case; empty list → 0.
- `time.test.js`: local→UTC for `Asia/Kolkata` (e.g. `2026-12-14` `10:00` → `2026-12-14T04:30:00.000Z`) and a DST zone (`America/New_York`) for robustness; 30-minute-grid check; midnight-crossing rejected.
- `validators.test.js`: password rule, time-grid rule, equipment duplicates, note-required rules.

**Integration tests**
- Auth: register (201, role member, password not returned); duplicate email 409; weak password 400; login ok; wrong password 401 with generic message; unknown email 401 same message; `/me` with and without token; expired/invalid token 401.
- Authorisation: member calling `POST /api/venues` → 403; coordinator ok.
- Venues/equipment: create, list, search, update, soft delete hides it from members, duplicate name 409, validation errors (closeTime ≤ openTime, capacity 0).
- Booking creation: valid → 201 pending with correct UTC instants; each 400 rule (past start, lead time, beyond max advance, outside open hours, off-grid minutes, duration > max, midnight crossing, attendees > capacity, duplicate equipment line, quantity > total); inactive venue → 409; overlap with approved → 409 `BOOKING_OVERLAP` with conflict details; touching end allowed; overlap with only a *pending* booking allowed; equipment over stock → 409 `EQUIPMENT_UNAVAILABLE`; peak-usage scenario where the naive sum would wrongly fail but the request is allowed.
- Listing: member sees only own; coordinator sees all; filters (status, venue, dates, search); pagination metadata; sort order.
- Access: member GET another member's booking → 404.
- Workflow: approve (200, fields set); approve twice → 409 transition; reject without note → 400; reject with note; cancel by owner (pending and approved); cancel by owner when already started → 409; coordinator cancel requires note; cancelled/rejected cannot be approved.
- **Approval conflict:** two pending bookings overlap; approve the first (200); approve the second → 409 `BOOKING_OVERLAP`. Same for equipment.
- **Concurrency:** fire two approvals for overlapping bookings at the same time (`Promise.all`); exactly one succeeds, one gets 409.
- Dashboard: member counts and upcoming; coordinator `venueUsage` aggregation numbers.
- Health: 200 and `database: "connected"`; config endpoint returns the settings.

### 13.2 Client (Vitest + Testing Library, jsdom)
`ProtectedRoute` redirects anonymous users; `StatusBadge` shows text for each status; `LoginPage` shows an error on 401 and disables the button while submitting; `BookingForm` shows validation messages (end before start, attendees above capacity) and does not call the API when invalid; `DayTimeline` renders approved bars, pending hatched bars and calls `onSelectFreeSlot`.

### 13.3 Manual test plan (`docs/manual-test-plan.md`)
Create this table with the **Actual result** and **Status** columns left empty (`Not run`). The applicant fills it in after running each test by hand.

| ID | Area | Test | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| M1 | Auth | Register new member, log out, log in | Lands on dashboard; token cleared on logout | | Not run |
| M2 | Auth | Wrong password | Generic error, no crash | | Not run |
| M3 | Access | Member opens `/coordinator/queue` | "No access" page | | Not run |
| M4 | Venues | Search "lab", min capacity 50 | Only Computer Lab 1 listed | | Not run |
| M5 | Availability | Open Seminar Hall for seeded +1 day | Bars 10–13 and 14–16, free slots 08–10, 13–14, 16–20 | | Not run |
| M6 | Booking | Free slot request with projector | Pending request created | | Not run |
| M7 | Booking | Overlapping request | Inline conflict note, server 409 shown | | Not run |
| M8 | Equipment | Request more than available | Stepper capped; server 409 if forced | | Not run |
| M9 | Queue | Approve seeded #5 | Becomes approved | | Not run |
| M10 | Queue | Approve seeded #3 | 409 overlap message, row unchanged | | Not run |
| M11 | Queue | Approve seeded #9 | 409 equipment unavailable | | Not run |
| M12 | Queue | Reject without note | Blocked with field error | | Not run |
| M13 | My bookings | Cancel pending booking | Status cancelled | | Not run |
| M14 | Manage | Deactivate a venue | Hidden from members' list | | Not run |
| M15 | States | Stop the API, reload a list | Error state with Retry; works after restart | | Not run |
| M16 | States | Filter with no matches | Empty state shown | | Not run |
| M17 | Responsive | 375 px wide | Drawer menu, cards instead of table, timeline scrolls horizontally | | Not run |
| M18 | Accessibility | Keyboard only through booking form and dialogs | All operable, focus visible | | Not run |

---

## 14. BUILD PHASES (do them in this order; verify and commit after each)

```mermaid
flowchart TD
  P0["Phase 0: Scaffold, tooling, first commit on main"] --> P1["Phase 1: Server foundation: env, db, app, errors, health, config endpoint"]
  P1 --> P2["Phase 2: Mongoose models and indexes"]
  P2 --> P3["Phase 3: Auth: register, login, me, role middleware"]
  P3 --> P4["Phase 4: Venues and equipment API"]
  P4 --> P5["Phase 5: Time utils, overlap and peak-usage logic with unit tests"]
  P5 --> P6["Phase 6: Bookings API: create, list, detail, approve, reject, cancel, availability"]
  P6 --> P7["Phase 7: Dashboard summary and seed script"]
  P7 --> P8["Phase 8: Client scaffold: Vite, router, tokens, auth context, API client"]
  P8 --> P9["Phase 9: Auth pages, venues, availability timeline, booking form"]
  P9 --> P10["Phase 10: My bookings, detail, coordinator queue, manage pages, dashboard"]
  P10 --> P11["Phase 11: Polish: states, responsive layout, accessibility"]
  P11 --> P12["Phase 12: Automated tests, fix bugs, manual test plan file"]
  P12 --> P13["Phase 13: README skeleton and final end-to-end verification"]
```

| Phase | Exit criteria (verify by running) |
|---|---|
| 0 | `git log` shows commits on `main`; `.env` ignored; root scripts exist |
| 1 | `npm run dev --prefix server` starts; `GET /api/health` shows connected; missing env var gives a readable exit message |
| 2 | Models load; indexes created in Atlas (check with the seed or a script) |
| 3 | Register/login/me work with a REST client; coordinator route returns 403 for a member |
| 4 | Venue and equipment CRUD works, validation errors have the standard shape |
| 5 | Unit tests for overlap/peak/time pass |
| 6 | All booking rules in 8.2 behave as specified, including transaction approval |
| 7 | `npm run seed` runs twice without error; summary endpoint returns sensible data |
| 8 | Client loads, proxy reaches the API, login works end to end |
| 9 | A member can log in, see availability, and create a booking from the UI |
| 10 | Coordinator can approve/reject/cancel and manage venues and equipment from the UI |
| 11 | Every page has loading/empty/error states; usable at 375 px; keyboard works |
| 12 | `npm test` passes for server and client; manual plan file exists |
| 13 | A fresh clone follows the README quick start and reaches a working app |

---

## 15. DOCUMENTATION THE BUILDER MUST LEAVE BEHIND

- **`README.md` skeleton** (the applicant finishes it): title, one-paragraph description, problem statement, feature list, tech stack table, architecture diagram (copy 11.1), project structure, database design summary, API overview table, **quick start** and **detailed setup** (clone → `npm run install:all` → `Copy-Item server\.env.example server\.env` and edit → `npm run seed` → `npm run dev` → open `http://localhost:5173`), demo logins, how to run tests, known limitations, future improvements, and empty headed sections for "Screenshots" and for the applicant's own development-tool journal (leave that one empty).
- **Known limitations to state honestly:** localStorage token (XSS exposure), no email notifications, single time zone, no recurring bookings, reducing equipment stock does not re-check already approved future bookings, in-memory test database needs a one-time binary download, free Atlas cluster limits.
- **Future improvements:** httpOnly cookie auth, email notifications, recurring bookings, calendar export, audit log, multi-campus support.

---

## 16. ACCEPTANCE CRITERIA (definition of done)

The project is done only when **all** of these are true and demonstrated by actually running them:

1. `npm run install:all`, `npm run seed`, `npm run dev` work from a fresh clone with only `server/.env` created from `.env.example`.
2. All demo scenarios in section 12 behave as described (clean approve, venue overlap 409, equipment 409).
3. Every endpoint in section 8 exists and returns the documented shapes and status codes.
4. `npm test` passes (server and client) and includes the cases in section 13.
5. No secret or `node_modules` in Git; `git status` clean; commits on `main`.
6. No unused files, no dead code, no `console.log` debugging noise, no TODOs.
7. The UI works at 375 px and 1280 px, with loading, empty and error states, and is operable by keyboard.
8. The final message to the applicant lists exactly what was built, how to run it, which commands were run and their real results, and any known problems.