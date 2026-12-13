import 'dotenv/config';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { getTestDatabaseUri } from './test-database.js';

const serverDirectory = fileURLToPath(new URL('../..', import.meta.url));
const testDatabaseUri = getTestDatabaseUri();

try {
  const output = execFileSync(process.execPath, ['scripts/seed.js'], {
    cwd: serverDirectory,
    env: {
      ...process.env,
      MONGODB_URI: testDatabaseUri,
      NODE_ENV: 'test'
    },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  const counts = output.match(/Users: \d+, Venues: \d+, Equipment: \d+, Bookings: \d+/);
  console.log(`Dedicated E2E fixture seed completed: ${counts?.[0] || 'seed completed'}.`);
} catch (error) {
  console.error('E2E database preflight failed while seeding the dedicated test database.');
  const output = String(error.stderr || '');
  const tlsError = output.match(/ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR|tlsv1 alert internal error/);
  if (tlsError) console.error(`Database connection error: ${tlsError[0]}.`);
  process.exit(1);
}

const playwrightCli = resolve(serverDirectory, 'node_modules/@playwright/test/cli.js');
const result = spawnSync(process.execPath, [playwrightCli, 'test', ...process.argv.slice(2)], {
  cwd: serverDirectory,
  env: {
    ...process.env,
    MONGODB_URI: testDatabaseUri,
    NODE_ENV: 'test'
  },
  stdio: 'inherit'
});

if (result.error) {
  console.error(`Could not start Playwright: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
