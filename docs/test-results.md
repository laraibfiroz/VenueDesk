# VenueDesk Test Results

Last verified: 2026-12-13

## Automated unit and integration tests

Command: `npm test`

| Suite | Test files | Tests | Result |
|---|---:|---:|---|
| Server (Vitest) | 9 | 37 | Passed |
| Client (Vitest and Testing Library) | 7 | 13 | Passed |
| **Total** | **16** | **50** | **Passed** |

These are server unit/integration tests and client component tests. Browser
acceptance results are recorded separately below.

## Production build

Command: `npm run build`

Result: passed with Vite 8.4.2.

## MongoDB Atlas and seed verification

- The Atlas database user authenticates against `admin`. The local
  `server/.env` URI omitted `authSource`, so it was corrected locally to specify
  `authSource=admin`; no URI or credential was displayed.
- The mobile-hotspot public IP changed between validations. The new current
  egress IP was not on the Atlas access list, so only that exact IP was added
  as a `/32` entry; no `0.0.0.0/0` entry exists.
- Atlas CLI verification showed the database user has `readWrite` only on
  `venuedesk` and `venuedesk_e2e`.
- `npm run db:check --prefix server`: passed (`Database connection OK.`),
  including the final check after the egress IP changed.
- `npm run seed`: passed against the dedicated application database with 4
  users, 7 venues, 6 equipment items, and 14 bookings.
- Direct Atlas-backed API checks verified the coordinator and member demo
  logins and both dashboard responses. Collection counts matched the seed.

Passwords, tokens, and database URIs are intentionally omitted.

## Playwright browser acceptance suite

Command: `npm run test:e2e --prefix server`

Result: **18 passed, 0 failed** using Chromium against the real Vite frontend,
Express API, and Atlas `venuedesk_e2e` database. This run was repeated after
the auth form accessibility and validation updates. The suite covers every scenario
M1–M18 in `manual-test-plan.md`, including registration/login, coordinator
permissions, venue search and availability, booking/equipment conflicts,
approval/rejection/cancellation, API recovery, empty states, 375px layout, and
keyboard accessibility.

The runner transforms the configured VenueDesk Atlas URI to the dedicated
`venuedesk_e2e` database and completes a seed before starting Playwright. Each
scenario resets fixtures. The E2E database access is limited to this database;
after the run, teardown was verified to leave users, venues, equipment, and
bookings all at zero. The application database remains separately seeded.

Genuine screenshots captured during passing scenarios:

- `screenshots/venuedesk-availability.png`
- `screenshots/venuedesk-coordinator-queue.png`

The earlier login screenshots are local-client smoke-check evidence only; they
are not counted among the 18 browser scenarios.

## CodeZero

All four CodeZero activities are complete and their findings are recorded in
`codezero-activity-log.md`. Activity 2's focused overlap test passed (1 file,
12 tests). Activity 3's focused login/booking tests passed (2 files, 3 tests
before the auth improvements); the resulting full suite passes 50 tests.
Activity 4 did not rerun Playwright or Atlas checks; their results here are the
previously recorded, independently verified runs.
