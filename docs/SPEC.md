# VenueDesk Requirements and Design

This document describes the current VenueDesk application and its principal design decisions. Verification history is recorded in [test-results.md](test-results.md); browser scenarios are listed in [manual-test-plan.md](manual-test-plan.md).

## 1. Purpose and scope

VenueDesk is a campus venue and equipment booking system. Student organisers request a venue and shared equipment for a time slot. Coordinators review requests, manage resources and resolve scheduling decisions. The application replaces booking workflows spread across messages and spreadsheets with a shared availability view and auditable booking status.

### Roles

| Role | Capabilities |
|---|---|
| Member | Register and sign in; browse venues and equipment; view availability; create requests; view and cancel eligible personal bookings. |
| Coordinator | Member capabilities; review all bookings; approve, reject or cancel eligible requests; create, update and deactivate venues and equipment. |

### Implemented scope

The application includes authentication, role-aware dashboards, venue/equipment browsing and management, venue and equipment availability, booking creation and status transitions, pagination/filtering for booking lists, and responsive browser pages.

Email notifications, password reset, recurring reservations, payments, file uploads, calendar export, real-time updates and multi-campus tenancy are not implemented.

## 2. Architecture

The client is a React single-page application. Vite serves it during development and proxies `/api` requests to the Express API. Express routes validate and authenticate requests before controllers call domain services and Mongoose models. MongoDB Atlas stores application data.

```mermaid
flowchart LR
  U["Browser"] --> C["React client / Vite"]
  C -->|"JSON over /api"| M["Express middleware"]
  M --> R["Routes and controllers"]
  R --> S["Booking, availability and dashboard services"]
  S --> D[("MongoDB Atlas via Mongoose")]
```

| Component | Responsibility |
|---|---|
| `client/src` | Pages, forms, client-side validation, routing, auth context and API calls. |
| `server/src/app.js` | Express middleware and route composition; can be imported without opening a network listener. |
| `server/src/server.js` | Validates server configuration, connects to MongoDB, starts the API listener and handles shutdown. |
| Routes and middleware | Request validation, authentication, role checks and rate limiting. |
| Controllers | HTTP orchestration and response serialization. |
| Services | Booking validation, conflict/availability checks, approval transactions and dashboard summaries. |
| Mongoose models | Collection schemas, indexes, timestamps, virtuals and JSON transforms. |

## 3. Functional requirements

### Authentication and access

- Public registration creates a member account; public login issues a signed JWT.
- Protected API requests use `Authorization: Bearer <token>`.
- Authentication verifies the token and reloads the user from MongoDB. Coordinator routes also check the current database role.
- User JSON output omits `passwordHash`.

### Venues and equipment

- Members can browse active venues and equipment. Venue search supports name/location and minimum capacity.
- Venue availability returns approved bookings, the current member's pending requests and free intervals within opening hours.
- Equipment availability reports total, in-use peak and remaining quantity for the requested interval.
- Coordinators can create, edit and deactivate venues/equipment. Deactivation is soft; existing booking history remains.

### Bookings

- An authenticated member can create a pending request with venue, local date/time, attendee count and optional equipment lines.
- The server checks venue activity/capacity/hours, time constraints, lead time and advance horizon, equipment state/quantity, approved venue conflicts and peak equipment use.
- Members can view their own bookings and cancel eligible future pending or approved bookings.
- Coordinators can review bookings, approve or reject pending requests, and cancel eligible bookings. Rejection requires a note; a coordinator cancelling another user's booking must provide a note.

### Dashboard

- Member summaries show own status counts and upcoming approved bookings.
- Coordinator summaries include pending/status counts, today's bookings and a venue-usage aggregation.

## 4. Scheduling and booking rules

### Time representation

The API accepts a campus-local date and time interpreted in the configured IANA `APP_TIMEZONE`. Luxon converts the local input to UTC before storage in `startAt` and `endAt`. Responses derive local date/time from those UTC instants. Times must be on a 30-minute grid and a booking may not cross midnight.

Booking duration, minimum lead time and maximum advance date use `MAX_BOOKING_HOURS`, `MIN_LEAD_MINUTES` and `MAX_ADVANCE_DAYS`. Venue opening/closing times use the same half-hour grid.

### Venue overlap

Intervals are half-open: `[start, end)`. They overlap exactly when `aStart < bEnd && aEnd > bStart`. Therefore a booking ending at 12:00 and one starting at 12:00 are adjacent, not conflicting. Only approved bookings block a venue; pending requests do not reserve it.

### Peak equipment use

For each requested equipment item, the availability service considers overlapping approved bookings, clips them to the requested window and creates start (`+quantity`) and end (`-quantity`) events. The sweep-line algorithm returns the maximum running quantity. Events at the same instant are ordered with ends before starts so adjacent reservations are not counted as concurrent. A request is unavailable when requested quantity exceeds total stock minus peak use.

### Approval transaction

Approval uses a MongoDB session transaction. It reloads the booking, requires pending status and a future start, verifies the venue remains active, and rechecks venue/equipment availability before changing status and decision metadata. It increments shared `bookingVersion` values on the venue and involved equipment records to make approvals touching the same resources contend. This is transaction-based coordination on a replica set, not a general lock over every application or external database write.

Allowed transitions are `pending -> approved`, `pending -> rejected`, `pending -> cancelled`, and `approved -> cancelled`. Rejected and cancelled bookings are final.

## 5. Data model

All models use Mongoose timestamps. ObjectId references connect bookings to users and venues; equipment lines are embedded in a booking.

| Collection | Fields and constraints |
|---|---|
| `users` | `name` (2-60), unique lower-case `email`, `passwordHash` (`select: false`), `role` (`member` or `coordinator`). |
| `venues` | `name`, description, location, capacity (1-5000), facilities, half-hour opening/closing times, `isActive`, `bookingVersion`. Name has a unique case-insensitive index. |
| `equipment` | Name, description, `totalQuantity` (0-1000), `isActive`, `bookingVersion`. Name has a unique case-insensitive index. |
| `bookings` | Venue/requester refs, title (3-100), purpose (max 500), attendees, UTC `startAt`/`endAt`, equipment lines, status, decision note/ref/time. End must be after start; at most 10 unique equipment lines with quantity 1-100. |

Booking indexes support venue/status/time conflict queries, requester history and status/time queries. User email is unique. JSON transforms expose string `id` values, omit internal fields and never return password hashes.

## 6. API contract

The API is mounted at `/api` and returns JSON. Protected endpoints require a bearer token. Success responses use a `data` property; paginated booking lists also include `pagination`. Errors use `{ "error": { "code": "...", "message": "...", "details": ... } }`.

| Area | Method and path | Access and purpose |
|---|---|---|
| System | `GET /api/health`, `GET /api/config` | Public health and client scheduling configuration. |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login` | Public registration and login. |
| Authentication | `GET /api/auth/me` | Authenticated current user. |
| Venues | `GET /api/venues`, `GET /api/venues/:id` | Authenticated list/detail; inactive records are coordinator-only. |
| Venues | `GET /api/venues/:id/availability?date=YYYY-MM-DD` | Authenticated availability and free slots. |
| Venues | `POST /api/venues`, `PUT /api/venues/:id`, `DELETE /api/venues/:id` | Coordinator create/update/deactivate. |
| Equipment | `GET /api/equipment`, `GET /api/equipment/availability` | Authenticated catalogue and time-window availability. |
| Equipment | `POST /api/equipment`, `PUT /api/equipment/:id`, `DELETE /api/equipment/:id` | Coordinator create/update/deactivate. |
| Bookings | `POST /api/bookings`, `GET /api/bookings`, `GET /api/bookings/:id` | Authenticated create/list/detail; members see only their own records. |
| Bookings | `PATCH /api/bookings/:id/approve`, `/reject` | Coordinator status decisions; approval rechecks resources transactionally. |
| Bookings | `PATCH /api/bookings/:id/cancel` | Owner or coordinator, subject to status, time and note rules. |
| Dashboard | `GET /api/dashboard/summary` | Authenticated role-specific summary. |

Common error outcomes include `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 BOOKING_OVERLAP`, `409 EQUIPMENT_UNAVAILABLE`, `409 INVALID_STATUS_TRANSITION`, `409 VENUE_INACTIVE` and `429 RATE_LIMITED`.

Key request contracts:

- Registration: `{ name, email, password }`; login: `{ email, password }`. Both return `{ data: { user, token } }` on success.
- Venue create/update accepts `name`, `description`, `location`, `capacity`, `facilities`, `openTime`, `closeTime` and (on update) `isActive`.
- Equipment create/update accepts `name`, `description`, `totalQuantity` and (on update) `isActive`.
- Booking create accepts `{ venueId, title, purpose?, attendees, date, startTime, endTime, equipment: [{ equipmentId, quantity }] }`.
- Booking list filters include `status`, `venueId`, local `dateFrom`/`dateTo`, `search`, `sort`, `page`, `limit` and coordinator-only `mine`.
- Approval accepts an optional `note`; rejection requires a 3-300 character `note`; cancellation accepts an optional note, required when a coordinator cancels another member's booking.
- Equipment availability requires `date`, `startTime` and `endTime`. Venue availability requires a local `date`.
- List responses use `data` plus pagination metadata where applicable. Booking timestamps are UTC instants with local date/time fields in serialized booking data.

## 7. Configuration and local operation

The server validates environment variables at startup. `server/.env.example` contains placeholders and non-secret defaults. `server/.env` is local and ignored by Git.

| Variable | Requirement |
|---|---|
| `MONGODB_URI` | Required Atlas URI for the `venuedesk` application database. |
| `JWT_SECRET` | Required, at least 32 characters. |
| `CLIENT_URL` | Required client URL used by CORS. |
| `APP_TIMEZONE` | Required valid IANA timezone. |
| `NODE_ENV`, `PORT`, `JWT_EXPIRES_IN` | Environment mode, listener port and token lifetime. |
| `MAX_BOOKING_HOURS`, `MIN_LEAD_MINUTES`, `MAX_ADVANCE_DAYS` | Booking policy limits with defaults in `.env.example`. |

Root npm scripts include `install:all`, `dev`, `seed`, `test`, `test:e2e`, `build` and `check:db`. Server scripts include `db:check`, `seed`, `make-coordinator`, `test` and `test:e2e`; client scripts include `dev`, `build`, `preview` and `test`.

`npm run seed` deletes and recreates the users, venues, equipment and bookings collections in the configured database. The target database must be verified before running the seed; it is not intended for production or unrelated data.

The E2E URI helper loads `server/.env` relative to its own file, permits only the configured Atlas host and a base database name of `venuedesk` or `venuedesk_e2e`, then rewrites the path to `/venuedesk_e2e`. If no URI is configured, it raises an explicit guard error. The test user needs `readWrite` access to that isolated database. Seed and teardown operate on the E2E database only.

## 8. Security and operational constraints

- Passwords are hashed with bcryptjs; login uses a generic invalid-credentials message.
- Zod schemas validate API inputs. Search terms are escaped before regex use.
- Helmet, configured CORS, JSON body limits and rate limits are applied in the Express app.
- JWTs are stored in browser `localStorage`; this leaves them accessible to injected scripts. This is a known limitation, not an XSS mitigation.
- MongoDB Atlas transactions require a transaction-capable replica set. The test suite uses `MongoMemoryReplSet`.
- The application has one configured campus timezone and depends on Atlas availability for database-backed operation.

## 9. Acceptance criteria and current evidence

The implementation is exercised by server unit/integration tests, client component tests and 18 Chromium Playwright scenarios. M1-M18 cover registration/login, role restrictions, venue search/availability, booking and equipment conflicts, coordinator decisions, cancellation, API recovery, empty states, a 375-pixel layout and keyboard operation. The detailed scenario list is maintained in `manual-test-plan.md`.

As of 2026-12-13, `npm test` passed 39 server tests and 13 client tests (52 total), `npm run build` passed, and root/server/client dependency audits reported zero vulnerabilities. `npm run check:db` passed on an earlier spot check but the later check failed with an Atlas TLS internal error.

The last complete Playwright run passed 18/18 before the shared calendar-date validation change. A later run passed 11 scenarios and 7 failed before assertions during Atlas fixture setup. The most recent attempt, before the E2E helper's working-directory-independent environment-path change, seeded the isolated fixtures but the API server failed to connect because Atlas returned an intermittent TLS internal error (`SystemOverloadedError`); no browser scenarios ran in that attempt. These are not reported as a current 18/18 pass. The helper path change was verified locally, but no new Playwright run was made after the latest database check failed. A teardown attempt after the latest failure also could not connect, so `venuedesk_e2e` may still contain the 4 users, 7 venues, 6 equipment items and 14 bookings from its successful preflight seed. The application database was not reset. No TLS verification was weakened.

The VS Code Problems tool reported `compileError: Error: Set MONGODB_URI in server/.env before running E2E tests.` for `server/tests/e2e/test-database.js`. This is the helper's intentional missing-configuration guard surfaced when the diagnostic context has no URI, not a syntax, spelling or lint error. The helper now resolves `server/.env` relative to itself. A root-directory invocation loads the configured URI and produces `/venuedesk_e2e`; with an empty URI, the same guard still fires. The Problems tool still reports the guard in its isolated context, while the normal helper invocation succeeds. `node --check` passes, and the URI is never printed.

## 10. Development attribution

VenueDesk development included CodeZero analysis and AI coding assistance. The four genuine CodeZero activities, assistant-performed verification and follow-up implementation work are distinguished in the README's CodeZero section and `codezero-activity-log.md`.
