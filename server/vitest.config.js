import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup/vitest.setup.js'],
    testTimeout: 30000,
    hookTimeout: 30000
  }
});
