import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup/vitest.setup.js'],
    exclude: [...configDefaults.exclude, 'tests/e2e/**'],
    testTimeout: 30000,
    hookTimeout: 30000
  }
});
