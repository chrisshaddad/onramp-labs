// Records the "video receipt" for INV-142: the invoice list and its pagination, with chapter cards and highlighted actions.
// Uses Playwright's page.screencast API (Playwright 1.59+). Works on the v1 and the v2 UI.
//
// Run: npm run receipt     (starts the app on port 3100 if it isn't running)
// Out: receipts/inv-142-invoice-list.webm (open it in Chrome to play it)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const PORT = Number(process.env.PORT ?? 3100);
const BASE = `http://localhost:${PORT}`;
const OUT = 'receipts/inv-142-invoice-list.webm';

async function appIsUp() {
  try { return (await fetch(`${BASE}/health`)).ok; } catch { return false; }
}

let server;
if (!(await appIsUp())) {
  server = spawn(process.execPath, ['app/server.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await appIsUp()); i++) await new Promise((r) => setTimeout(r, 100));
}

mkdirSync('receipts', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const started = Date.now();

// The pagination nav holds one link on page 1 (next) and one on the last page (previous), whatever they're called.
const navLink = () => page.locator('nav[aria-label="Pagination"] a').first();
const highlightNav = () => page.evaluate(() => {
  const nav = document.querySelector('nav[aria-label="Pagination"]');
  if (nav) { nav.style.outline = '3px solid #e09a2d'; nav.style.background = '#fdecc8'; nav.style.padding = '6px'; }
});

try {
  await page.screencast.start({ path: OUT, size: { width: 1280, height: 720 } });
  await page.screencast.showActions({ position: 'top-right', duration: 900 });

  await page.goto(`${BASE}/login`);
  await page.screencast.showChapter('INV-142: Invoice list', {
    description: 'Signed in as Acme: my invoices, newest first, 5 per page.',
    duration: 3000,
  });

  await page.getByRole('button', { name: 'Sign in as Acme' }).click();
  await page.getByRole('heading', { name: 'Invoices' }).waitFor();
  await page.waitForTimeout(2000);

  await highlightNav();
  await page.screencast.showChapter('Pagination', {
    description: 'Next page, then back. The indicator follows.',
    duration: 3000,
  });
  await navLink().click();
  await page.getByText(/^Page 2 of \d+$/).waitFor();
  await highlightNav();
  await page.waitForTimeout(2000);
  await navLink().click();
  await page.getByText(/^Page 1 of \d+$/).waitFor();
  await highlightNav();
  await page.waitForTimeout(1500);

  await page.screencast.showChapter('Recorded by a script', {
    description: 'Same steps as the tests, the same video every time. Evidence for the PR.',
    duration: 3000,
  });
} finally {
  await page.screencast.stop();
  await browser.close();
  server?.kill();
}

console.log(`Saved ${OUT} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
