# VenueDesk Manual Test Plan

These are automated Playwright acceptance scenarios, not tests performed
manually. Command: `npm run test:e2e --prefix server`. The actual-result and
status columns below record the last complete Chromium run, which passed all 18
scenarios against the real Vite frontend, Express API, and dedicated Atlas
`venuedesk_e2e` database before the recent shared calendar-date validation
change. A later run passed 11 scenarios; 7 did not reach assertions because
Atlas fixture seeding failed intermittently with a TLS alert. Subsequent
retries failed before browser scenarios because of Atlas TLS errors. See
`test-results.md` for the latest verification details; the earlier 18/18 result
is not a claim that the latest code has passed a complete browser run.

During the earlier complete run, fixtures were reseeded before each test and
teardown was verified to leave all four E2E collections empty.

| ID | Area | Test | Expected result | Actual result | Status |
|---|---|---|---|---|---|
| M1 | Auth | Register new member, log out, log in | Lands on dashboard; token cleared on logout | Playwright registered a unique member, logged out, logged in again, and reached the dashboard. | Passed (automated Playwright) |
| M2 | Auth | Wrong password | Generic error, no crash | The login form showed the generic invalid-credentials message. | Passed (automated Playwright) |
| M3 | Access | Member opens `/coordinator/queue` | "No access" page | A member was denied access and shown the no-access page. | Passed (automated Playwright) |
| M4 | Venues | Search "lab", min capacity 50 | Only Computer Lab 1 listed | Search and capacity filters returned Computer Lab 1 and excluded Computer Lab 2. | Passed (automated Playwright) |
| M5 | Availability | Open Seminar Hall for seeded +1 day | Bars 10–13 and 14–16, free slots 08–10, 13–14, 16–20 | Seeded approved bookings and all three free intervals were shown. | Passed (automated Playwright) |
| M6 | Booking | Free slot request with projector | Pending request created | A pending request was created in the free slot with one projector. | Passed (automated Playwright) |
| M7 | Booking | Overlapping request | Inline conflict note, server 409 shown | The API rejected the overlapping request and the form showed the conflict. | Passed (automated Playwright) |
| M8 | Equipment | Request more than available | Stepper capped; server 409 if forced | The stepper was disabled at zero available; a forced API request returned `EQUIPMENT_UNAVAILABLE` (409). | Passed (automated Playwright) |
| M9 | Queue | Approve seeded #5 | Becomes approved | The coordinator approved the seeded Python Bootcamp request; API state was verified as approved. | Passed (automated Playwright) |
| M10 | Queue | Approve seeded #3 | 409 overlap message, row unchanged | Approval was rejected for the venue conflict and the pending row remained. | Passed (automated Playwright) |
| M11 | Queue | Approve seeded #9 | 409 equipment unavailable | Approval was rejected for unavailable equipment and the booking remained pending. | Passed (automated Playwright) |
| M12 | Queue | Reject without note | Blocked with field error | The rejection dialog required a note and kept the booking pending. | Passed (automated Playwright) |
| M13 | My bookings | Cancel pending booking | Status cancelled | The member cancelled the booking; UI and API both showed `cancelled`. | Passed (automated Playwright) |
| M14 | Manage | Deactivate a venue | Hidden from members' list | The coordinator deactivated Open Air Stage; it was absent from the member venue search. | Passed (automated Playwright) |
| M15 | States | Stop the API, reload a list | Error state with Retry; works after restart | The UI showed an API error and Retry, then recovered after the API restarted. | Passed (automated Playwright) |
| M16 | States | Filter with no matches | Empty state shown | A unique no-match search displayed the empty state. | Passed (automated Playwright) |
| M17 | Responsive | 375 px wide | Drawer menu, cards instead of table, timeline scrolls horizontally | At 375 px, the drawer and mobile queue cards appeared and the timeline scrolled horizontally. | Passed (automated Playwright) |
| M18 | Accessibility | Keyboard only through booking form and dialogs | All operable, focus visible | Keyboard navigation submitted a booking, showed visible focus, and operated the cancellation dialog. | Passed (automated Playwright) |
