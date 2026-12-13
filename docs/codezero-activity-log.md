# CodeZero Development Activity Report

This report records four genuine CodeZero panel activities and separates panel findings from subsequent repository verification and implementation. Automated checks performed by the coding assistant are not attributed to the applicant.

## 1. Repository architecture exploration

**Task.** Summarize the client/server architecture, entry points, models, booking workflows, tests and key documentation.

**Findings.** CodeZero described a React/Vite client in `client/src`, an Express/Mongoose API in `server/src`, and root npm scripts. It identified the `User`, `Venue`, `Equipment` and `Booking` models; authentication, booking, availability and coordinator workflows; unit, integration, component and Playwright tests; and the main project documents.

**Verification.** The automated assistant checked the cited bootstrap and composition files (`client/src/main.jsx`, `client/src/App.jsx`, `server/src/app.js`, `server/src/routes/index.js` and `server/src/server.js`) and confirmed the four model files. At the time, the repository had 9 server test files / 37 tests, 6 client test files / 11 tests, and 18 listed Playwright scenarios. Those counts are historical, not the current test inventory.

**Outcome.** The architecture summary matched the source. No implementation changes were requested for this activity.

## 2. Booking overlap and equipment usage

**Task.** Explain the half-open interval rule and peak equipment sweep, inspect the focused unit tests and run them.

**Findings.** `overlaps()` uses `aStart < bEnd && aEnd > bStart`, so adjacent valid ranges do not overlap. `peakUsage()` clips approved booking ranges to the requested window, creates quantity start/end events and sums the largest concurrent usage. End events sort before start events at equal timestamps. The service call sites use approved bookings; the utility assumes validated timestamps and positive quantities.

**Verification.** CodeZero reported `npm run test --prefix server -- tests/unit/overlap.test.js` passing 1 file / 12 tests. The automated assistant independently ran the same command and also observed 12 passing tests. Source review confirmed the venue conflict query and the equipment availability callers in `booking.service.js` and `availability.service.js`.

**Outcome.** The focused test suite found no overlap or peak-usage defect; no implementation change was needed.

## 3. Authentication forms and accessibility

**Task.** Review login, registration and booking validation/error states, keyboard accessibility and their component/browser tests.

**Findings.** CodeZero identified shared accessible field rendering and booking validation, along with auth forms that retained stale inline errors, lacked required/autocomplete hints and did not focus the first invalid field. It also noted silent booking-availability failures, missing title/purpose `maxLength`, and dialog error-description/focus improvements. One panel claim needed correction: registration's client validator did not enforce the server's 72-character password maximum; the server schema enforced it.

**Verification.** CodeZero reported `npm run test --prefix client -- src/tests/LoginPage.test.jsx src/tests/BookingForm.test.jsx` passing 2 files / 3 tests. The automated assistant reran that command and observed the same result. The assistant then implemented the follow-up login/registration improvements and added focused tests; the subsequent full client suite passed. These implementation and rerun activities were performed by the automated coding assistant, not claimed as applicant-performed checks.

**Outcome.** Login and registration now mark required fields, set autocomplete hints, focus the first invalid input and clear a field's error when edited; login checks basic email format. Booking availability error feedback and the noted dialog improvements remain known opportunities.

## 4. Test evidence and documentation review

**Task.** Compare the test-results report, M1-M18 plan, README and interview-preparation material; distinguish recorded evidence from checks not performed by CodeZero.

**Findings.** CodeZero reviewed test counts and found that the M1-M18 entries represented automated Playwright scenarios. Its first client inventory was 6 files / 11 tests; a later rerun found 7 files / 13 tests after including `RegisterPage.test.jsx`. At that point, `docs/test-results.md` still reported the earlier 6/11 count, so it was stale. The report also noted the suite was Chromium-only and that some client pages/dialogs had limited component coverage.

**Verification.** CodeZero ran server Vitest (9 files / 37 tests), client Vitest (initially 6 files / 11 tests, then 7 files / 13 tests) and the production build, which passed. CodeZero did not rerun Atlas or Playwright. A separate earlier full browser run passed 18/18 before the later calendar-date validation change. The automated assistant later corrected the stale 6/11 report and has now rerun `npm test` and the production build; current counts and latest Atlas-dependent browser attempts are recorded in `docs/test-results.md`.

**Outcome.** Documentation now distinguishes panel findings, independently verified results and historical runs. The latest Playwright retry on the current code seeded the isolated database but could not start the API because Atlas returned an intermittent TLS internal error (`SystemOverloadedError`); no browser assertions ran in that retry. The subsequent guarded teardown also could not connect, so the E2E database may still contain fixtures; the main application database was not reset.
