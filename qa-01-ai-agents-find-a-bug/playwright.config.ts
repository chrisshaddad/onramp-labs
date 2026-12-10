import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.PORT ?? 3100);
const V2 = process.env.APP_V2 === '1';

export default defineConfig({
  testDir: './tests',
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: 'chrome', // the laptop's installed Google Chrome: no browser download needed
    trace: 'retain-on-failure',
    actionTimeout: 5_000, // a missing link fails in 5 s, not 30
  },
  projects: [
    { name: 'demo', testDir: './tests' }, // what the agents write during the session
    { name: 'reference', testDir: './reference/tests' }, // fallback if the live AI run drifts
  ],
  webServer: {
    command: `node app/server.mjs${V2 ? ' --v2' : ''}`,
    url: `http://localhost:${PORT}/health`,
    reuseExistingServer: true,
    env: { PORT: String(PORT) },
  },
});
