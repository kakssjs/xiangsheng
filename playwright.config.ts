import { defineConfig, devices } from '@playwright/test';

// Browser tests for the demo player and the trainers (WORKFLOW.md §10). They need the sample
// video (npm run media:sample) and a client and server build (npm run build), and start the
// built app themselves on a port nothing else uses. Each checkout working at the same time
// (several git worktrees, for example) sets BROWSER_TEST_PORT to its own.
const port = process.env.BROWSER_TEST_PORT ?? '3100';
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './test/browser',
  testMatch: /.*\.browser-spec\.ts/,
  fullyParallel: true,
  // Each test file gets its own worker so one failure doesn't hide the others.
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: origin,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node dist/main',
    url: `${origin}/healthz`,
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      // Not "production": that hides draft content, and the sample lesson is a draft.
      NODE_ENV: 'test',
      PORT: port,
      SITE_URL: origin,
      LOG_LEVEL: 'warn',
    },
  },
});
