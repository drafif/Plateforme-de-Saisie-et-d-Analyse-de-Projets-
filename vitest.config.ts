import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/tests/unit/**/*.test.ts'],
    setupFiles: ['src/tests/setup.ts'],
    restoreMocks: true,
    // Figé pour que les tests ne dépendent pas du .env local.
    env: {
      TZ: 'UTC',
      VITE_API_URL: 'http://api.test/api',
    },
    coverage: {
      provider: 'v8',
      reportsDirectory: 'coverage',
      reporter: ['text', 'html'],
      include: ['src/*.ts', 'src/services/*.ts'],
      exclude: ['src/vite-env.d.ts', 'src/types.ts'],
    },
  },
});
