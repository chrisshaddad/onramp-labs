import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3100);
const V2 = process.env.APP_V2 === '1';

export default defineConfig({
  testDir: './tests',
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome', // your installed Google Chrome: no browser download needed
    trace: 'retain-on-failure',
    actionTimeout: 5_000, // a missing link fails in 5 s, not 30
  },
  projects: [
    { name: 'demo', testDir: './tests' }, // the tests the agents write
    { name: 'reference', testDir: './reference/tests' }, // fallback tests if your agent run goes off track
  ],
  webServer: {
    command: `node app/server.mjs${V2 ? ' --v2' : ''}`,
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: true,
    env: { PORT: String(PORT) },
  },
});
