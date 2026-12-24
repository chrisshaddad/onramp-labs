# qa-01-ai-agents-find-a-bug

Playwright's test agents (planner, generator, healer) run inside Claude Code against a small invoices app. The planner writes a test plan from the ticket, you edit the plan, the generator turns it into Playwright tests, and after a deliberate UI change breaks one test, the healer repairs it. The run ends with a captioned video receipt of the tested flow.

The agents get the ticket and a browser, never the code: `.claude/settings.json` denies them `app/`, and `CLAUDE.md` tells them to test through the browser only.

Unlike the database and Docker labs, this one runs on the host, not in a container: Claude Code drives a real Chrome window through Playwright's MCP server.

## Setup (once)

Prerequisites: Node 20 or later, Google Chrome, Claude Code (desktop app or CLI).

```
cd qa-01-ai-agents-find-a-bug
npm ci
npx playwright install ffmpeg
npm run verify
```

- `npx playwright install ffmpeg` downloads the small video encoder that `page.screencast` needs. The tests use your installed Chrome (`channel: 'chrome'`), so no browser download.
- `npm run verify` should print four PASS lines (about 30 s) and writes `recorded-run.md`.
- The agent definitions (`.claude/agents/`) and `.mcp.json` are committed. After a Playwright upgrade, regenerate them with `npx playwright init-agents --loop=claude` and review the diff: it overwrites `.mcp.json`. It doesn't touch `CLAUDE.md` or `.claude/settings.json`.
- `CLAUDE.md` tells the agents to treat the app as a black box, to plan from the ticket, one scenario per criterion, and to keep the ticket's expected results. `.claude/settings.json` backs the first rule with a permission deny on `app/`. Both load when Claude Code is opened in this folder.

## Before a run

```
npm run reset
npm start
```

Leave `npm start` running (http://localhost:3100). Open Claude Code in this folder, so it picks up the agents, the MCP server, `CLAUDE.md` and the settings. In the desktop app, open the folder as the session's working folder; with the CLI, run `claude` from here.

## Steps

The prompts are in [PROMPTS.md](PROMPTS.md), ready to paste.

| # | Do | Expected |
|---|---|---|
| 1 | Open http://localhost:3100, click "Sign in as Acme". Read `TICKET.md`. | Acme's invoices, 5 per page, "Page 1 of 2". INV-142 has four acceptance criteria. |
| 2 | In Claude Code: prompt 1 (planner) | A Chrome window opens and the agent explores; a plan with one scenario per criterion appears in `specs/invoice-list.md` |
| 3 | Open the plan and edit it: add the "only my invoices" scenario from `PROMPTS.md` if it isn't there, or sharpen an expected result. | The plan is plain Markdown you own. |
| 4 | Prompt 2 (generator), then `npm test` | Test files in `tests/`, all passing. |
| 5 | Stop the app (Ctrl+C), `npm run start:v2`, then `npm test` | The pagination links are now "Next" and "Back". The pagination test fails in about 5 s: `getByRole('link', { name: 'Next page' })` not found. |
| 6 | Prompt 3 (healer), which says the rename was on purpose | It reruns the test, inspects the page, updates the two locators, reruns: green. Read its diff: locators changed, expected results unchanged. Without the "on purpose" line it tends to mark the test `test.fixme()` instead, its safe default when it believes the test is right. If it changed an expectation, prompt 4 undoes that. |
| 7 | `npm run receipt`, then open `receipts/inv-142-invoice-list.webm` in Chrome | A 15 to 20 s video: chapter cards, highlighted clicks, the pagination nav outlined |

The agents' output varies run to run: exact wording, file names and number of tests differ. That's expected.

## Fallback

If your agent run goes off track:

- Plans: `reference/specs/invoice-list.plan.md` (as drafted, four scenarios) and `invoice-list.reviewed.md` (with scenario 5).
- Tests: `npm run test:reference` runs the reviewed tests: 3 passed on the app, and on the v2 UI 2 passed, 1 failed (`pages forward and back`). Or copy `reference/tests/invoice-list.spec.ts` into `tests/` instead of running prompt 2.
- The healer's fix, by hand: change `'Next page'` to `'Next'` and `'Previous page'` to `'Back'` in the failing test. If the healer skipped the test instead, remove its `test.fixme()` line first.
- The receipt script doesn't use AI and works on both UIs, so step 7 always works.

## What's in the folder

| Path | What it is |
|---|---|
| `app/server.mjs` | The invoices app, no dependencies. `--v2` renames the pagination links to "Back" and "Next". |
| `TICKET.md` | The ticket the agents work from |
| `tests/seed.spec.ts` | Seed test: signed in as Acme on the invoice list. The planner and generator start from it. |
| `specs/` | Where the planner saves plans |
| `.claude/agents/`, `.mcp.json` | Playwright's agent definitions for Claude Code, and its test MCP server |
| `CLAUDE.md`, `.claude/settings.json` | Rules the agents load (black box, plan from the ticket, expected results from the ticket) and the permission deny on `app/` |
| `PROMPTS.md` | The prompts, ready to paste |
| `reference/` | Fallback plans and tests |
| `scripts/receipt.mjs` | Records the video receipt with `page.screencast` (chapters, action highlights) |
| `scripts/reset.mjs` | Removes what the agents wrote last time (keeps the seed) |
| `scripts/verify.mjs` | Checks the lab without the AI part; writes `recorded-run.md` |
| `.claude/skills/record-walkthrough/` | How to record a captioned walkthrough video live with agent-browser and ffmpeg, plus its caption and highlight overlay. Claude Code loads it as a skill. Videos go in `recordings/`. |

## Troubleshooting

- **PowerShell: "npx.ps1 cannot be loaded because running scripts is disabled":** use `npm.cmd` and `npx.cmd` (for example `npx.cmd playwright install ffmpeg`), or allow scripts for your user with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- **Port 3100 in use:** set `PORT` (PowerShell: `$env:PORT=3200; npm start`) and use the same value for `npm test`.
- **"Executable doesn't exist ... ffmpeg":** run `npx playwright install ffmpeg`.
- **"Chromium distribution 'chrome' is not found":** install Google Chrome, or run `npx playwright install chromium` and remove `channel: 'chrome'` from `playwright.config.ts`.
- **Claude Code doesn't list the playwright-test agents, or reads `app/server.mjs`:** it was opened in another folder. Open it in `qa-01-ai-agents-find-a-bug`.
- **The pagination test fails before step 5:** a v2 server is still running on 3100. Stop it and run `npm start`.
- **Step 5 doesn't fail:** the v1 server is still running. Stop it first, then `npm run start:v2`.

## Verified

`npm run verify` checks the reference tests on both UIs, the receipt and the agent files, and writes the results to `recorded-run.md`. Last run: see that file. The live agent steps (2, 4 and 6) need Claude Code and are not part of the check.
