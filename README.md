# VenueDesk

VenueDesk is a campus venue and equipment booking system built using the MERN stack. It allows student organisers to request venues and equipment while coordinators manage approvals, resource availability and scheduling conflicts.

## 1. Problem and motivation

Campus event bookings are often coordinated through messages and shared spreadsheets. That makes venue availability difficult to track, creates duplicate requests, and leaves equipment conflicts until late in the planning process. VenueDesk puts requests, approval decisions and shared-resource availability in one workflow.

## 2. Screenshots

### Member dashboard

See booking-status totals and upcoming events at a glance.

![Member dashboard with booking totals and an upcoming reservation](docs/screenshots/venuedesk-member-dashboard.png)

### Venue availability

Review a real approved booking alongside the venue timeline and open slots.

![Computer Lab 1 availability timeline and free time slots](docs/screenshots/venuedesk-venue-availability.png)

### Create a booking

Preview a request for Seminar Hall with a free time slot and selected equipment.

![New booking form with Seminar Hall, date, time and equipment selections](docs/screenshots/venuedesk-create-booking.png)

### My bookings

Track existing requests across approved, pending and cancelled statuses.

![Member booking list with existing booking statuses](docs/screenshots/venuedesk-my-bookings.png)

### Coordinator booking queue

Review pending requests with approval and rejection controls.

![Coordinator booking queue with pending requests and decision controls](docs/screenshots/venuedesk-coordinator-approval-queue.png)

### Coordinator equipment management

Review current equipment stock, activation status and management actions.

![Coordinator equipment inventory with quantities and status controls](docs/screenshots/venuedesk-coordinator-equipment.png)

## 3. Features

### Members

- Register, sign in and view a personal dashboard.
- Browse venues and equipment; search venues by name/location and capacity.
- View approved bookings, pending requests and available venue time.
- Request a venue and equipment for a campus-local time slot.
- Review and cancel eligible personal bookings.

### Coordinators

- Review all booking requests and approve, reject or cancel eligible bookings.
- Manage venues and equipment, including activation state.
- See booking status summaries and upcoming venue usage.
- Receive conflict and equipment-shortage feedback when approving.

## 4. Technical highlights

- **Half-open intervals:** booking ranges use `[start, end)`. `overlaps()` applies `aStart < bEnd && aEnd > bStart`, so adjacent bookings do not overlap.
- **Venue conflicts:** only approved bookings block a venue. The service query uses the same strict start/end comparisons as the overlap utility.
- **Equipment sweep line:** approved equipment bookings are clipped to the requested window, converted to quantity events, sorted and accumulated; the maximum running total is peak concurrent use.
- **Adjacent equipment events:** end events are ordered before start events at equal timestamps, so back-to-back bookings do not count as simultaneous use.
- **Approval transactions:** approval reloads the pending booking and rechecks venue and equipment availability in a MongoDB transaction. It updates shared version fields for the venue and equipment. This coordinates conflicting approvals on a replica set; it is not a general-purpose lock for unrelated writes.
- **Role-based access:** bearer JWT authentication reloads the current user from MongoDB, and route middleware restricts coordinator operations to the coordinator role.
- **Campus-local time:** request dates and times are interpreted in `APP_TIMEZONE` with Luxon and stored as UTC `Date` values. Response formatting converts stored instants back to campus-local date/time.

## 5. Technology stack

| Area | Technologies |
|---|---|
| Runtime and API | Node.js 24, Express 5 |
| Data and validation | MongoDB Atlas, Mongoose 9, Zod 4 |
| Authentication | JSON Web Tokens, bcryptjs |
| Client | React 19, Vite 8, React Router 7, Axios |
| UI | Hand-written CSS, Lucide icons, self-hosted Inter |
| Tests | Vitest, Supertest, Testing Library, mongodb-memory-server, Playwright |

## 6. Architecture

```mermaid
flowchart LR
  B["Browser"] --> C["React client (Vite)"]
  C -->|"JSON /api"| M["Express middleware"]
  M --> R["Routes and controllers"]
  R --> S["Services and business rules"]
  S --> D[("MongoDB Atlas via Mongoose")]
```

In development, Vite proxies `/api` to the Express server.

## 7. Project structure

```text
client/src/                  React pages, components, context, API client and tests
server/src/                  Express app, routes, models, services and validation
server/scripts/              Database check, seed and coordinator promotion
server/tests/                Unit, integration and Playwright acceptance tests
docs/SPEC.md                 Requirements and design reference
docs/test-results.md         Dated verification record
docs/codezero-activity-log.md CodeZero development activity report
docs/screenshots/            Genuine application screenshots
```

## 8. Database design

The application stores four collections:

| Collection | Main data |
|---|---|
| `users` | Name, unique email, password hash and `member`/`coordinator` role |
| `venues` | Name, location, capacity, facilities, opening hours and active state |
| `equipment` | Name, description, total quantity and active state |
| `bookings` | Venue/requester references, attendees, UTC start/end, equipment lines and status/decision data |

Each booking embeds equipment lines with an equipment reference and requested quantity. Indexes support unique user email and venue/equipment names, venue conflict lookup, user booking lists and status queries. Password hashes are excluded from user JSON output.

## 9. Setup and installation

### Clone and install

Use Windows PowerShell or another terminal:

```powershell
git clone https://github.com/laraibfiroz/VenueDesk.git
Set-Location VenueDesk
node --version
npm --version
npm run install:all
```

Use Node.js 24 LTS and npm 10 or later.

### Configure MongoDB Atlas

1. Create a MongoDB Atlas **M0 Free** cluster in a supported region.
2. Create a database user with `readWrite` access to `venuedesk`. The E2E suite also requires `readWrite` access to `venuedesk_e2e`.
3. In Atlas Network Access, add the current development machine's public IP as a specific access-list entry. Do not use `0.0.0.0/0`.
4. Copy the Atlas connection string and set its database path to `venuedesk`.
   If the user authenticates against `admin`, retain `authSource=admin`.
   URL-encode special characters in the database username/password if needed.

### Configure the server

The following PowerShell command creates the local environment file only if it does not already exist:

```powershell
if (-not (Test-Path 'server\.env')) {
    Copy-Item 'server\.env.example' 'server\.env'
}
```

Edit `server/.env` locally. Keep credentials out of chat and Git.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Atlas URI for the `venuedesk` database |
| `JWT_SECRET` | Random secret of at least 32 characters |
| `JWT_EXPIRES_IN` | Token lifetime; defaults to `1d` |
| `NODE_ENV` | `development`, `test` or `production` |
| `PORT` | API port; defaults to `5000` |
| `CLIENT_URL` | Client origin, normally `http://localhost:5173` |
| `APP_TIMEZONE` | IANA campus timezone, for example `Asia/Kolkata` |
| `MAX_BOOKING_HOURS` | Maximum booking duration; defaults to 8 |
| `MIN_LEAD_MINUTES` | Minimum booking lead time; defaults to 30 |
| `MAX_ADVANCE_DAYS` | Booking horizon; defaults to 60 |

Verify the Atlas connection before seeding:

```powershell
npm run check:db
```

## 10. Running the application

Before the first run, verify `MONGODB_URI` points to the dedicated `venuedesk` application database, then seed:

```powershell
npm run seed
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The API health endpoint is [http://localhost:5000/api/health](http://localhost:5000/api/health).

**Seed warning:** `npm run seed` deletes and recreates all users, venues, equipment and bookings in the database selected by `MONGODB_URI`. Never run it against production or unrelated data.

To install Playwright's Chromium browser and run the isolated E2E suite:

```powershell
Set-Location server
npx playwright install chromium
Set-Location ..
npm run test:e2e
```

The E2E runner validates the Atlas URI and targets only `venuedesk_e2e`.

## 11. Demo accounts

These accounts are created by the seed script and are for local demonstration:

| Role | Email | Password |
|---|---|---|
| Coordinator | `coordinator@venuedesk.test` | `Coordinator123` |
| Member | `member@venuedesk.test` | `Member12345` |
| Member | `ananya@venuedesk.test` | `Member12345` |
| Member | `rohan@venuedesk.test` | `Member12345` |

## 12. API overview

All business endpoints require a bearer token unless marked public. Coordinator-only operations are enforced on the server.

| Area | Endpoints |
|---|---|
| System (public) | `GET /api/health`, `GET /api/config` |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Venues | `GET/POST /api/venues`, `GET/PUT/DELETE /api/venues/:id`, `GET /api/venues/:id/availability` |
| Equipment | `GET /api/equipment`, `GET /api/equipment/availability`, `POST /api/equipment`, `PUT/DELETE /api/equipment/:id` |
| Bookings | `GET/POST /api/bookings`, `GET /api/bookings/:id`, `PATCH /api/bookings/:id/approve`, `/reject`, `/cancel` |
| Dashboard | `GET /api/dashboard/summary` |

## 13. Testing and verification

Run the local checks from the repository root:

```powershell
npm test
npm run build
npm run check:db
npm run test:e2e
```

| Check | Latest result |
|---|---|
| Server unit/integration tests | 39 passed (9 files) |
| Client component tests | 13 passed (7 files) |
| Total unit/component tests | 52 passed |
| Production build | Passed |
| Dependency audits | Zero reported vulnerabilities in root, server and client dependency trees |
| Atlas connection check | One spot check passed; the most recent check failed with a TLS internal error |
| Historical complete Playwright run | 18/18 passed before the shared date-validation change |
| Later full Playwright run | 11 passed; 7 could not complete because Atlas fixture seeding failed with a TLS alert |
| Most recent Playwright retry (before E2E env-path fix) | E2E fixtures seeded, then API startup failed with Atlas TLS `SystemOverloadedError`; no browser scenarios ran |

The recent failures are connectivity/setup failures, not failed browser assertions. The latest preflight seeded 4 users, 7 venues, 6 equipment items and 14 bookings into `venuedesk_e2e`; the app server then failed TLS startup. A subsequent guarded teardown attempt also failed to connect, so that isolated test database may still contain those fixtures. The application database was not reset. The E2E helper's working-directory-independent `.env` loading and `/venuedesk_e2e` target were verified locally; no new Playwright run was made after the latest database check failed. No TLS checks were weakened. See [the detailed test record](docs/test-results.md) and [the M1-M18 scenario list](docs/manual-test-plan.md).

## 14. CodeZero development experience

The activities below are based on CodeZero panel responses.

| Activity | How CodeZero helped | Verification performed and by whom | Actual outcome |
|---|---|---|---|
| 1. Repository exploration | Summarized the React/Vite client, Express/Mongoose API, models, booking flows, tests and documentation. | The automated assistant checked the cited entry points and model files against the repository. | Architecture summary matched the source; no CodeZero implementation changes. The counts cited then are historical. |
| 2. Booking overlap and equipment usage | Explained half-open intervals, peak concurrent usage, clipping and end-before-start ordering; reviewed approved-only booking checks. | CodeZero reported 12 focused overlap tests passing; the automated assistant independently reran the same command and got 12/12. | The implementation matched the described behavior; no change was required. |
| 3. Authentication forms and accessibility | Identified stale errors, missing required/autocomplete semantics and first-error focus, plus booking/dialog accessibility gaps. | CodeZero reported 3 focused login/booking tests; the automated assistant reran them. The agent implemented follow-up auth-form improvements and verified tests. | Auth forms now include required/autocomplete hints, focus the first invalid field, clear edited field errors and check basic login email format. Other reported gaps remain documented observations. |
| 4. Test evidence and documentation | Compared test reports and the M1-M18 browser scenarios; noted coverage gaps. | CodeZero ran server/client suites and the build, then reran the client suite after finding a new test file. It did not rerun Atlas or Playwright. The automated assistant later reconciled the report. | CodeZero's client result changed from 6 files/11 tests to 7/13; the report was corrected. Current results are 52 unit/component tests; Playwright history and the latest Atlas failure are reported separately. |

## 15. Known limitations and future improvements

**Known limitations**

- JWTs are stored in `localStorage`, so injected scripts could access them.
- The application supports one campus timezone; recurring bookings and email notifications are not implemented.
- Reducing equipment stock does not revalidate already approved future bookings.
- The E2E suite depends on Atlas availability and runs in Chromium only.

**Possible improvements**

- Move authentication to `HttpOnly`, `Secure`, `SameSite` cookies with appropriate CSRF protections.
- Add notifications, recurring bookings, audit logging, calendar export and multi-campus support.
- Recheck future approved equipment reservations when stock is reduced.
- Expand page/dialog accessibility automation and browser coverage.

Development included CodeZero analysis and AI coding assistance. The activity report above distinguishes CodeZero findings, automated verification and implementation work.
