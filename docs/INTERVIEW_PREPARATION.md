# VenueDesk Interview Preparation

Use this as a study guide. Be prepared to explain the code and distinguish
automated test evidence from work that has not yet been verified.

## Short project summary

VenueDesk lets club members request campus venues and equipment, while
coordinators approve or reject requests. Bookings use campus-local time at the
API boundary and UTC instants in MongoDB. Only approved bookings consume
availability.

## Architecture

The React client uses React Router, context providers, and Axios API modules.
Vite proxies `/api` requests to the Express server during development. The
server separates routes, controllers, services, Mongoose models, validation,
and middleware. MongoDB stores users, venues, equipment, and bookings.

When describing a request, trace it through the actual route, validation
middleware, controller, service, and model rather than describing only the
folder structure.

## Booking rules worth explaining

- `server/src/utils/overlap.js` treats ranges as half-open: two bookings
  conflict only when `aStart < bEnd` and `aEnd > bStart`. Back-to-back bookings
  therefore do not conflict.
- `peakUsage` clips approved equipment bookings to the requested window, then
  sweeps start/end events. End events are processed before start events at the
  same instant so adjacent bookings do not inflate peak usage.
- `createPendingBooking` validates the request, checks venue and equipment
  state, validates time bounds and lead time, and checks current approved
  bookings before creating a pending record.
- `approveBooking` reloads the booking in a MongoDB transaction, rechecks
  availability, increments version fields on the venue and equipment documents,
  and only then saves the approved status. Those writes provide a conflict
  point for concurrent approvals.

## Authentication and authorization

The authentication middleware verifies the bearer JWT, then loads the user
from MongoDB for each request. This means deleted users and role changes are
not determined solely by claims embedded in an old token. Role authorization is
handled separately by middleware.

## Testing strategy and current evidence

The verified `npm test` run reported 37 server tests across 9 files and 9 client
tests across 5 files. The server tests include unit and in-memory database
integration tests; the client tests are component tests.

A separate integrated-browser Playwright smoke interaction verified required
field messages on an empty login submission. The 18 manual acceptance scenarios
have not been run, and the standalone Playwright test runner is not configured.
The Atlas connection check currently fails during TLS negotiation, so the seed
script and real demo-account logins remain unverified. Consult
`docs/test-results.md` before making claims about test coverage.

## Questions to practice

1. Why are booking times stored as UTC while the user enters local times?
2. Why do pending bookings not block one another?
3. Why is equipment availability based on peak concurrent usage instead of
   summing every booking that overlaps the requested window?
4. How do the venue/equipment version writes help concurrent approval checks?
5. What can the in-memory replica-set tests prove, and what still requires an
   Atlas connection?
6. Which of the 18 manual scenarios have actually been executed? Use the
   current manual test plan and results report, not assumptions.

## Known verification gaps

- Atlas live connectivity, the main database seed, demo logins, and the 18
  Playwright acceptance scenarios have been verified.
- All four requested CodeZero activities have genuine recorded results. The
  evidence-comparison activity did not rerun Atlas or Playwright; see the test
  results and CodeZero activity log for which checks were independently run.

The public repository is available at
https://github.com/laraibfiroz/VenueDesk.

