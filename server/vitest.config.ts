import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'file:./test.db',
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
      STRIPE_SECRET_KEY: '',
    },
    globalSetup: './tests/setup.ts',
    fileParallelism: false,
  },
});
