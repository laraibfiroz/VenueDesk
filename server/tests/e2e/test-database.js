import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

export function getTestDatabaseUri() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI in server/.env before running E2E tests.');
  }

  const uri = new URL(process.env.MONGODB_URI);
  const database = decodeURIComponent(uri.pathname.replace(/^\/|\/$/g, ''));

  if (!['mongodb:', 'mongodb+srv:'].includes(uri.protocol)) {
    throw new Error('E2E tests require a MongoDB connection URI.');
  }
  if (!uri.hostname.endsWith('.mongodb.net')) {
    throw new Error('E2E tests require the configured Atlas cluster.');
  }
  if (database !== 'venuedesk' && database !== 'venuedesk_e2e') {
    throw new Error('Refusing to reset a database other than venuedesk_e2e.');
  }

  uri.pathname = '/venuedesk_e2e';
  return uri.toString();
}
