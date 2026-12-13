# VenueDesk Test Results

Last verified: 2026-12-13

## Automated unit and integration tests

Command: `npm test`

| Suite | Test files | Tests | Result |
|---|---:|---:|---|
| Server (Vitest) | 9 | 39 | Passed |
| Client (Vitest and Testing Library) | 7 | 13 | Passed |
| **Total** | **16** | **52** | **Passed** |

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
- The Atlas CLI reported the M0 cluster was not paused, and the current
  public IPv4 was present as an exact `/32` access-list entry.
- `npm run check:db` passed on an earlier spot check. The latest required check
  failed with `tlsv1 alert internal error`; Atlas connections remain
  intermittent and the MongoDB driver reported `SystemOverloadedError` during
  the E2E server startup.
- The application database seed was not rerun during the final audit because
  `npm run seed` deletes and recreates all four collections. Its previously
  verified counts remain 4 users, 7 venues, 6 equipment items, and 14 bookings.
  Earlier direct Atlas-backed API checks verified the demo logins and dashboard
  responses; these were not repeated during this audit.

Passwords, tokens, and database URIs are intentionally omitted.

## E2E helper diagnostic

The VS Code Problems tool reported `compileError: Error: Set MONGODB_URI in
server/.env before running E2E tests.` for `server/tests/e2e/test-database.js`.
The helper intentionally raises this error when no URI is configured. It now
resolves `server/.env` relative to its own file rather than relying on the
working directory. From the repository root, the helper loads the configured
URI and returns only the `/venuedesk_e2e` database path; with an empty URI, the
guard still fires. The Problems tool continued to report the same error in its
isolated diagnostic context, which does not provide the configured URI.
`node --check` passed for the helper and E2E runner. This was not a spelling,
lint or JavaScript syntax error, and database isolation was not weakened.

## Playwright browser acceptance suite

Command: `npm run test:e2e --prefix server`

The last complete passing run recorded **18 passed, 0 failed** using Chromium
against the real Vite frontend, Express API, and Atlas `venuedesk_e2e` database.
It preceded the recent shared calendar-date validation change. After that change,
a full attempt reported 11 passed and 7 failures while per-test fixture seeding
failed with an Atlas TLS alert before those tests reached their assertions.
Subsequent retries failed before browser scenarios: one during E2E database
preflight, and one after seeding when the app server's MongoDB connection failed
with a TLS internal error (`SystemOverloadedError`). Therefore the latest code
does not have a newly verified 18/18 browser run; these failures indicate
intermittent Atlas connectivity, not failed scenario assertions.

The most recent Playwright attempt occurred before the E2E helper's
working-directory-independent `.env` loading change. That helper change passed
local path/guard checks, but a new Playwright run was not attempted after the
latest `npm run check:db` failed.

The runner transforms the configured VenueDesk Atlas URI to the dedicated
`venuedesk_e2e` database and completes a seed before starting Playwright. Each
scenario resets fixtures. The E2E database access is limited to this database.
The latest retry seeded 4 users, 7 venues, 6 equipment items, and 14 bookings,
but the app server did not start, so automatic teardown did not run. A direct
attempt to run the existing isolated E2E teardown also failed to connect with
the Atlas TLS error. The `venuedesk_e2e` database may still contain the seeded
fixtures. The application database was not reset.

Genuine screenshots captured during the earlier passing run:

- `screenshots/venuedesk-availability.png`
- `screenshots/venuedesk-coordinator-queue.png`

The earlier login screenshots are local-client smoke-check evidence only; they
are not counted among the 18 browser scenarios.

## CodeZero

All four CodeZero activities are complete and their findings are recorded in
`codezero-activity-log.md`. Activity 2's focused overlap test passed (1 file,
12 tests). Activity 3's focused login/booking tests passed (2 files, 3 tests
before the auth improvements). Activity 4 did not rerun Playwright or Atlas
checks; the browser history and current Atlas connectivity limitations are
distinguished above.
