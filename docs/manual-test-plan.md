# VenueDesk Manual Test Plan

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
