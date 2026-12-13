import { randomUUID } from 'node:crypto';
import { test, expect, signIn, apiRequest, apiData, seededDate, venueByName, equipmentByName, bookingByTitle, tabTo } from './fixtures.js';

test('M1 registers, logs out, and logs in a new member', async ({ page }) => {
  const email = `e2e-${randomUUID()}@example.test`;
  const password = `A${randomUUID().replaceAll('-', '')}7`;

  await page.goto('/register');
  await page.getByLabel('Name').fill('Playwright Member');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test('M2 shows a generic error for a wrong password', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Fill member' }).click();
  await page.getByLabel('Password').fill('WrongPassword9');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid email or password');
});

test('M3 denies a member access to the coordinator queue', async ({ page }) => {
  await signIn(page, 'member');
  await page.goto('/coordinator/queue');
  await expect(page.getByRole('heading', { name: 'No access' })).toBeVisible();
  await expect(page.getByText('You do not have permission to view this page.')).toBeVisible();
});

test('M4 filters venues by search and minimum capacity', async ({ page }) => {
  await signIn(page, 'member');
  await page.goto('/venues');
  await page.getByLabel('Search').fill('lab');
  await page.getByLabel('Minimum capacity').fill('50');
  await expect(page.getByRole('heading', { name: 'Computer Lab 1' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Computer Lab 2' })).toHaveCount(0);
});

test('M5 shows seeded availability and free slots for Seminar Hall', async ({ page }, testInfo) => {
  await signIn(page, 'member');
  const venue = await venueByName(page, 'Seminar Hall');
  const date = await seededDate(1);
  await page.goto(`/venues/${venue.id}?date=${date}`);
  await expect(page.getByRole('button', { name: /Approved Web Dev Workshop.*10:00 to 13:00/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Approved Photography Club Talk.*14:00 to 16:00/ })).toBeVisible();
  const slots = page.locator('.free-slots');
  await expect(slots).toContainText(/08:00\s*[–-]\s*10:00/);
  await expect(slots).toContainText(/13:00\s*[–-]\s*14:00/);
  await expect(slots).toContainText(/16:00\s*[–-]\s*20:00/);
  await page.screenshot({ path: testInfo.outputPath('venue-availability.png'), fullPage: true });
});

test('M6 submits a free-slot booking with a projector', async ({ page }) => {
  await signIn(page, 'member');
  const venue = await venueByName(page, 'Seminar Hall');
  const date = await seededDate(1);
  await page.goto(`/venues/${venue.id}?date=${date}`);
  await page.getByRole('link', { name: /08:00\s*[–-]\s*10:00/ }).click();
  await page.getByLabel('Title').fill('Playwright free-slot request');
  await page.getByLabel('Attendees').fill('24');
  await page.getByRole('button', { name: 'Add Projector' }).click();
  const projectorRow = page.locator('.equipment-row').filter({ hasText: 'Projector' });
  await expect(projectorRow.locator('[aria-live="polite"]')).toHaveText('1');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await expect(page).toHaveURL(/\/my-bookings$/);
  const bookingRow = page.locator('.booking-row').filter({ hasText: 'Playwright free-slot request' });
  await expect(bookingRow).toContainText('Projector ×1');
});

test('M7 shows the server conflict for an overlapping venue request', async ({ page }) => {
  await signIn(page, 'member');
  const venue = await venueByName(page, 'Seminar Hall');
  const date = await seededDate(1);
  const query = new URLSearchParams({ venueId: venue.id, date, startTime: '11:00', endTime: '12:30' });
  await page.goto(`/book?${query}`);
  await page.getByLabel('Title').fill('Playwright overlapping request');
  await page.getByLabel('Attendees').fill('20');
  await page.getByRole('button', { name: 'Request booking' }).click();
  await expect(page.locator('.booking-form [role="alert"]')).toContainText('already booked');
  await expect(page.locator('.booking-form [role="alert"]')).toContainText('Web Dev Workshop');
});

test('M8 caps the equipment stepper and the API rejects a forced shortage', async ({ page }) => {
  await signIn(page, 'member');
  const venue = await venueByName(page, 'Computer Lab 1');
  const projector = await equipmentByName(page, 'Projector');
  const date = await seededDate(3);
  const query = new URLSearchParams({ venueId: venue.id, date, startTime: '17:30', endTime: '18:00' });
  await page.goto(`/book?${query}`);
  await expect(page.getByRole('button', { name: 'Add Projector' })).toBeDisabled();

  const response = await apiRequest(page, 'POST', '/bookings', {
    venueId: venue.id,
    title: 'Forced projector shortage',
    attendees: 10,
    date,
    startTime: '17:30',
    endTime: '18:00',
    equipment: [{ equipmentId: projector.id, quantity: 1 }]
  });
  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('EQUIPMENT_UNAVAILABLE');
});

test('M9 approves seeded pending booking #5', async ({ page }, testInfo) => {
  await signIn(page, 'coordinator');
  await page.goto('/coordinator/queue');
  const row = page.getByRole('row').filter({ hasText: 'Python Bootcamp (50)' });
  await expect(row).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('coordinator-queue.png'), fullPage: true });
  await row.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('dialog', { name: 'Approve booking' }).getByRole('button', { name: 'Approve' }).click();
  await expect(row).toHaveCount(0);
  const booking = await bookingByTitle(page, 'Python Bootcamp (50)');
  expect(booking.status).toBe('approved');
});

test('M10 keeps seeded pending booking #3 pending after a venue conflict', async ({ page }) => {
  await signIn(page, 'coordinator');
  await page.goto('/coordinator/queue');
  const title = 'Debate Rehearsal (40)';
  const row = page.getByRole('row').filter({ hasText: title });
  await row.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('dialog', { name: 'Approve booking' }).getByRole('button', { name: 'Approve' }).click();
  await expect(row.getByRole('alert')).toContainText('already booked');
  await expect(row.getByRole('button', { name: 'Approve' })).toBeVisible();
  expect((await bookingByTitle(page, title)).status).toBe('pending');
});

test('M11 keeps seeded pending booking #9 pending when equipment is unavailable', async ({ page }) => {
  await signIn(page, 'coordinator');
  await page.goto('/coordinator/queue');
  const title = 'Slides Review (30)';
  const row = page.getByRole('row').filter({ hasText: title });
  await row.getByRole('button', { name: 'Approve' }).click();
  await page.getByRole('dialog', { name: 'Approve booking' }).getByRole('button', { name: 'Approve' }).click();
  await expect(row.getByRole('alert')).toContainText('Not enough equipment');
  expect((await bookingByTitle(page, title)).status).toBe('pending');
});

test('M12 requires a rejection note before rejecting a booking', async ({ page }) => {
  await signIn(page, 'coordinator');
  await page.goto('/coordinator/queue');
  const title = 'Core Team Sync (10)';
  const row = page.getByRole('row').filter({ hasText: title });
  await row.getByRole('button', { name: 'Reject' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reject booking' });
  await dialog.getByRole('button', { name: 'Reject' }).click();
  await expect(dialog.getByRole('alert')).toContainText('at least 3 characters');
  expect((await bookingByTitle(page, title)).status).toBe('pending');
});

test('M13 cancels the member’s pending booking', async ({ page }) => {
  await signIn(page, 'member');
  await page.goto('/my-bookings');
  const title = 'Music Society Jam (60)';
  const row = page.locator('.booking-row').filter({ hasText: title });
  await row.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('dialog', { name: 'Cancel booking' }).getByRole('button', { name: 'Cancel booking' }).click();
  await expect(page.locator('.toast')).toContainText('Booking cancelled');
  await expect(row).toContainText('cancelled');
  expect((await bookingByTitle(page, title)).status).toBe('cancelled');
});

test('M14 deactivates a venue and hides it from members', async ({ page }) => {
  await signIn(page, 'coordinator');
  await page.goto('/coordinator/venues');
  const row = page.getByRole('row').filter({ hasText: 'Open Air Stage' });
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await page.getByRole('dialog', { name: 'Deactivate venue' }).getByRole('button', { name: 'Deactivate' }).click();
  await expect(row).toContainText('Inactive');
  await page.getByRole('button', { name: 'Log out' }).click();
  await signIn(page, 'member');
  await page.goto('/venues');
  await page.getByLabel('Search').fill('Open Air Stage');
  await expect(page.getByRole('heading', { name: 'No venues match your search' })).toBeVisible();
});

test('M15 shows an API error with Retry while stopped, then recovers', async ({ page, request }) => {
  await signIn(page, 'member');
  await page.goto('/venues');
  await expect(page.getByLabel('Search')).toBeVisible();
  const stopped = await request.post('http://127.0.0.1:5100/stop');
  expect(stopped.ok()).toBeTruthy();
  await page.getByLabel('Search').fill('retry after api restart');
  await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();

  const started = await request.post('http://127.0.0.1:5100/start');
  expect(started.status()).toBe(202);
  await expect.poll(async () => {
    try {
      return (await request.get('http://127.0.0.1:5000/api/health', { timeout: 1_000 })).status();
    } catch (error) {
      if (error.message.includes('ECONNREFUSED')) return 0;
      throw error;
    }
  }, { timeout: 30_000 }).toBe(200);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('heading', { name: 'No venues match your search' })).toBeVisible();
});

test('M16 shows the empty state when no venues match', async ({ page }) => {
  await signIn(page, 'member');
  await page.goto('/venues');
  await page.getByLabel('Search').fill(`no-match-${randomUUID()}`);
  await expect(page.getByRole('heading', { name: 'No venues match your search' })).toBeVisible();
});

test('M17 supports the 375px mobile drawer, card queue, and scrolling timeline', async ({ page }) => {
  await signIn(page, 'coordinator');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/coordinator/queue');
  await expect(page.locator('.queue-mobile')).toBeVisible();
  await expect(page.locator('.queue-desktop')).toBeHidden();
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.locator('.sidebar')).toHaveClass(/open/);
  await expect(page.locator('.sidebar').getByRole('link', { name: 'Manage venues' })).toBeVisible();

  const venue = await venueByName(page, 'Seminar Hall');
  await page.goto(`/venues/${venue.id}?date=${await seededDate(1)}`);
  const timeline = page.locator('.timeline-scroll');
  await expect.poll(() => timeline.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
});

test('M18 uses keyboard navigation for booking submission and cancellation dialog', async ({ page }) => {
  await signIn(page, 'member');
  const venue = await venueByName(page, 'Seminar Hall');
  const date = await seededDate(1);
  const query = new URLSearchParams({ venueId: venue.id, date, startTime: '08:00', endTime: '10:00' });
  await page.goto(`/book?${query}`);

  await expect(page.getByLabel('Title')).toBeVisible();
  await tabTo(page, (active) => active.id === 'booking-title');
  await page.keyboard.type('Keyboard-only booking');
  await tabTo(page, (active) => active.tag === 'BUTTON' && active.text === 'Request booking');
  const focusStyle = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  expect(focusStyle).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/my-bookings$/);

  const row = page.locator('.booking-row').filter({ hasText: 'Keyboard-only booking' });
  await expect(row).toBeVisible();
  await tabTo(page, (active) => active.tag === 'BUTTON' && active.text === 'Cancel');
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Cancel booking' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(row).toContainText('cancelled');
});
