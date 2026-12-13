import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test as base, expect } from '@playwright/test';
import { getTestDatabaseUri } from './test-database.js';

const serverDirectory = fileURLToPath(new URL('../..', import.meta.url));

export const test = base;
export { expect };

test.beforeEach(() => {
  try {
    execFileSync(process.execPath, ['scripts/seed.js'], {
      cwd: serverDirectory,
      env: {
        ...process.env,
        MONGODB_URI: getTestDatabaseUri(),
        NODE_ENV: 'test'
      },
      stdio: 'pipe'
    });
  } catch (error) {
    throw new Error(`Could not reset the dedicated E2E database (exit ${error.status ?? 'unknown'}).`);
  }
});

export async function signIn(page, role) {
  await page.goto('/login');
  await page.getByRole('button', { name: `Fill ${role}` }).click();
  const profileLoaded = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/auth/me' && response.ok()
  );
  await page.getByRole('button', { name: 'Log in' }).click();
  await profileLoaded;
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
}

export async function apiRequest(page, method, path, data) {
  return page.evaluate(async ({ method, path, data }) => {
    const token = localStorage.getItem('venuedesk_token');
    const response = await fetch(`/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(data === undefined ? {} : { 'Content-Type': 'application/json' })
      },
      ...(data === undefined ? {} : { body: JSON.stringify(data) })
    });
    const body = await response.json();
    return { status: response.status, ok: response.ok, body };
  }, { method, path, data });
}

export async function apiData(page, path) {
  const response = await apiRequest(page, 'GET', path);
  if (!response.ok) throw new Error(`VenueDesk API returned ${response.status} for ${path}.`);
  return response.body.data;
}

export async function seededDate(offset) {
  const { DateTime } = await import('luxon');
  return DateTime.now()
    .setZone(process.env.APP_TIMEZONE || 'Asia/Kolkata')
    .startOf('day')
    .plus({ days: offset })
    .toFormat('yyyy-MM-dd');
}

export async function venueByName(page, name) {
  const venues = await apiData(page, '/venues');
  const venue = venues.find((item) => item.name === name);
  if (!venue) throw new Error(`Seeded venue not found: ${name}`);
  return venue;
}

export async function equipmentByName(page, name) {
  const equipment = await apiData(page, '/equipment');
  const item = equipment.find((entry) => entry.name === name);
  if (!item) throw new Error(`Seeded equipment not found: ${name}`);
  return item;
}

export async function bookingByTitle(page, title) {
  const query = new URLSearchParams({ search: title, limit: '50' });
  const bookings = await apiData(page, `/bookings?${query}`);
  return bookings.find((booking) => booking.title === title);
}

export async function tabTo(page, predicate, limit = 80) {
  for (let index = 0; index < limit; index += 1) {
    await page.keyboard.press('Tab');
    const active = await page.evaluate(() => {
      const element = document.activeElement;
      return {
        id: element?.id || '',
        tag: element?.tagName || '',
        text: element?.textContent?.trim() || '',
        ariaLabel: element?.getAttribute('aria-label') || ''
      };
    });
    if (predicate(active)) return active;
  }
  throw new Error('Could not reach the expected control using keyboard navigation.');
}
