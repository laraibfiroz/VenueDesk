# VenueDesk Test Results

Last verified: 2026-12-13

## Automated tests

Command: `npm test`

| Suite | Test files | Tests | Result |
|---|---:|---:|---|
| Server (Vitest) | 9 | 37 | Passed |
| Client (Vitest and Testing Library) | 5 | 9 | Passed |
| **Total** | **14** | **46** | **Passed** |

These are server unit/integration tests and client component tests. They do not
prove that the 18 browser scenarios in `manual-test-plan.md` pass.

## Production build

Command: `npm run build`

Result: passed with Vite 8.4.2.

## Browser smoke check

The local Vite application rendered its login page in the integrated browser.
A Playwright interaction submitted the empty login form and verified that both
the email and password required-field messages appeared. The two captured
screenshots are:

- `screenshots/venuedesk-login.png`
- `screenshots/venuedesk-login-validation.png`

This was one limited UI smoke check, not execution of the 18-scenario acceptance
plan. The API was not running for this check, so API requests from the page
returned 502 responses.

No standalone Playwright test suite or Playwright package is configured in the
repository.

## MongoDB Atlas

Command: `npm run db:check --prefix server`

Result: failed during TLS negotiation with `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR`.
The failure occurs before MongoDB authentication. See the final report for
network diagnostics and the requested alternate-network test.

The seed script was not run because a database connection has not been verified.
No seeded users, venues, equipment, bookings, or demo-account logins have been
verified against Atlas.

## Manual acceptance scenarios

All 18 scenarios in `manual-test-plan.md` remain **Not run**. Passing the 46
automated tests or the single browser smoke check is not counted as passing
those scenarios.
