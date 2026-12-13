# VenueDesk

VenueDesk is a MERN-stack campus venue and equipment booking application. Student-club organisers request venue and equipment reservations, and coordinators approve or reject those requests while the system prevents venue conflicts and shared equipment shortages.

**Public repository:** [github.com/laraibfiroz/VenueDesk](https://github.com/laraibfiroz/VenueDesk)

## Problem statement

Campus venues are commonly organised through chat, paper forms, or spreadsheets, causing double bookings and unavailable equipment. VenueDesk provides a single booking workflow with local-time scheduling, availability displays, approval rules, and conflict-safe approval.

## Features

- Member and coordinator roles
- Venue and equipment browsing
- Local campus-time booking with 30-minute slots
- Venue conflict and peak equipment-usage checks
- Booking approval, rejection, cancellation, and filtering
- Coordinator management for venues and equipment
- Dashboard summaries and seeded demo scenarios
- Responsive, keyboard-accessible UI

## Tech stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 24 |
| Server | Express 5, Mongoose 9, Zod 4 |
| Auth | JSON Web Tokens, bcryptjs |
| Database | MongoDB Atlas |
| Client | React 19, Vite 8, React Router 7 library mode |
| HTTP | Axios |
| Tests | Vitest, Supertest, Testing Library, mongodb-memory-server, Playwright |

## Architecture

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

## Project structure

- `server/src` — Express application, Mongoose models, routes, controllers, services, middleware, validators, and utilities
- `server/scripts` — database check, seed, and coordinator promotion scripts
- `server/tests` — unit, integration, and Playwright acceptance test suites
- `client/src` — React pages, components, contexts, API modules, utilities, styles, and tests
- `docs/SPEC.md` — complete application specification
- `docs/manual-test-plan.md` — M1–M18 automated browser acceptance scenarios and outcomes

## Database design

The application uses `users`, `venues`, `equipment`, and `bookings` collections. Bookings reference their venue and requester and embed equipment lines containing an equipment reference and quantity. Booking times are stored as UTC `Date` values; the API converts between UTC and the configured campus timezone.

## API overview

| Area | Endpoints |
|---|---|
| System | `GET /api/health`, `GET /api/config` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Venues | `GET/POST /api/venues`, `GET/PUT/DELETE /api/venues/:id`, `GET /api/venues/:id/availability` |
| Equipment | `GET/POST /api/equipment`, `GET /api/equipment/availability`, `PUT/DELETE /api/equipment/:id` |
| Bookings | `GET/POST /api/bookings`, `GET /api/bookings/:id`, `PATCH approve/reject/cancel` |
| Dashboard | `GET /api/dashboard/summary` |

## Quick start

1. Install Node.js 24 LTS and npm 10+.
2. From the repository root, run:

```powershell
npm run install:all
Copy-Item server\.env.example server\.env
```

3. Edit `server/.env` with your MongoDB Atlas URI and a JWT secret of at least 32 characters.
4. Seed and start:

```powershell
npm run seed
npm run dev
```

5. Open `http://localhost:5173`.

`npm run seed` deletes and recreates the users, venues, equipment, and bookings
in the database configured by `MONGODB_URI`. Confirm that it points to the
dedicated VenueDesk database before running it; never use it for production or
unrelated data.

## Detailed setup

- Create a MongoDB Atlas free-cluster database named `venuedesk`.
- Use a database user that can read and write that database.
- For the E2E suite, grant that user `readWrite` on the separate `venuedesk_e2e` database as well.
- Copy `server/.env.example` to `server/.env`; never commit `server/.env`.
- `MONGODB_URI` must point to the `venuedesk` database.
- `JWT_SECRET` must contain at least 32 characters.
- Windows PowerShell commands should be run from the repository root.

## Demo logins

| Role | Email | Password |
|---|---|---|
| Coordinator | `coordinator@venuedesk.test` | `Coordinator123` |
| Member | `member@venuedesk.test` | `Member12345` |
| Member | `ananya@venuedesk.test` | `Member12345` |
| Member | `rohan@venuedesk.test` | `Member12345` |

To promote an existing account:

```powershell
npm run make-coordinator --prefix server -- prefix@venuedesk.test
```

## Running checks

```powershell
npm test
npm run build
npm run check:db
npm run test:e2e
```

The server unit and integration tests use Vitest and an in-memory MongoDB replica set. The client tests use Vitest and Testing Library.

The Playwright suite runs the 18 browser scenarios in `docs/manual-test-plan.md`
against the real Vite frontend and Express API. It requires the Atlas connection
in `server/.env` and derives the isolated `venuedesk_e2e` database; the E2E seed
script resets only that database. The suite stops before seeding if the Atlas
connection cannot be established.

Install Chromium once from the `server/` directory with `npx playwright install chromium`.

## Known limitations

- JWT tokens are stored in localStorage, exposing them to XSS.
- There are no email notifications.
- The application uses a single campus timezone.
- Recurring bookings are not supported.
- Reducing an equipment item's stock does not re-check already approved future bookings.
- The in-memory test database requires a one-time MongoDB binary download.
- A free Atlas cluster has service and storage limits.

## Future improvements

- httpOnly cookie authentication
- Email notifications
- Recurring bookings
- Calendar export
- Audit logging
- Multi-campus support

## Screenshots

![VenueDesk login page](docs/screenshots/venuedesk-login.png)

![VenueDesk login form validation](docs/screenshots/venuedesk-login-validation.png)

![VenueDesk seeded venue availability](docs/screenshots/venuedesk-availability.png)

![VenueDesk coordinator booking queue](docs/screenshots/venuedesk-coordinator-queue.png)

The login screenshots show the local client UI. The venue availability and
coordinator queue screenshots were captured during passing Playwright scenarios
against the real application and isolated Atlas E2E database.

## Test results

The latest recorded test breakdown, build, browser-scenario coverage and run
history, seeded database verification, and screenshots are in
[docs/test-results.md](docs/test-results.md).

## CodeZero Usage

All four requested CodeZero activities are complete. They covered repository
exploration, overlap logic, form validation/accessibility, and a comparison of
test evidence and documentation. Findings were checked against source; selected
auth-form improvements were implemented and tested. The
[CodeZero activity log](docs/codezero-activity-log.md) records genuine panel
results and distinguishes prior recorded runs from checks not rerun by CodeZero.

