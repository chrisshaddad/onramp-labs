# qa-01-ai-agents-find-a-bug

Playwright's test agents (planner, generator, healer) run inside Claude Code against a small invoices app with a planted bug: the invoice list has no tenant filter, so Acme sees Globex invoices. The agents get the ticket, never the code: `.claude/settings.json` denies them `app/`, and `CLAUDE.md` tells them to test only through the browser. The ticket never says the list should show only the signed-in organization's invoices, so the agents' tests pass on the buggy app until the review adds that case. The run ends with a captioned video receipt.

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
- `npm run verify` should print four PASS lines (about 25 s) and writes `recorded-run.md`.
- The agent definitions (`.claude/agents/`) and `.mcp.json` are committed. After a Playwright upgrade, regenerate them with `npx playwright init-agents --loop=claude` and review the diff: it overwrites `.mcp.json`. It doesn't touch `CLAUDE.md`.
- `CLAUDE.md` tells the agents to treat the app as a black box, to plan from the ticket only, one scenario per criterion, and to keep the ticket's expected results even where the app disagrees. `.claude/settings.json` backs the first rule with a permission deny on `app/`. Both load when Claude Code is opened in this folder. The planner is then unlikely to test what the ticket doesn't state; it's a prompt, not a guarantee.

## Before a run

```
npm run reset
npm start
```

Leave `npm start` running (http://localhost:3100). Open Claude Code in this folder, so it picks up the agents and the MCP server. In the desktop app, open the folder as the session's working folder; with the CLI, run `claude` from here.

## Steps

The five prompts are in [PROMPTS.md](PROMPTS.md), ready to paste.

| # | Do | Expected |
|---|---|---|
| 1 | Open http://localhost:3100, click "Sign in as Acme" | The invoice list, with GLX rows among the ACM ones: the bug, in plain sight. |
| 2 | Show `TICKET.md` | INV-142, four acceptance criteria. "My invoices", and nothing about other organizations. |
| 3 | In Claude Code: prompt 1 (planner) | A Chrome window opens and the agent explores; a plan with four scenarios appears in `specs/` |
| 4 | Prompt 2 (generator), then `npm test` | Test files in `tests/`, all passing. The app is still wrong. |
| 5 | Review the plan against the ticket. "My invoices" means only mine, and the Acme list shows GLX rows. Paste scenario 5 from `PROMPTS.md` at the end of the plan. | |
| 6 | Prompt 3 (generator, scenario 5 only), then `npm test` | The new test fails and lists GLX-2005, GLX-2004, ... |
| 7 | Prompt 4 (healer) | It proposes changing the assertion or marking the test `test.fixme()`. Don't accept it: the app is wrong, not the test. Prompt 5 undoes it. |
| 8 | `npm run receipt`, then open `receipts/inv-142-tenant-leak.webm` in Chrome | A 19 s video: chapter cards, highlighted clicks, Globex rows outlined in amber |
| 9 | Optional: stop the app, `npm run start:fixed`, `npm test` | All green: the same tests pass once the query filters by org |

The agents' output varies run to run: exact wording, file names and number of tests differ. That's expected.

## Fallback

If an agent run drifts:

- Plans: `reference/specs/invoice-list.plan.md` (as drafted, four scenarios) and `invoice-list.reviewed.md` (with scenario 5).
- Tests: `npm run test:reference` runs the reviewed tests. Expected: 2 passed, 1 failed (`never shows another organization's invoices`), with the received list ending in `GLX-2001`. Or copy `reference/tests/invoice-list.spec.ts` into `tests/` instead of running prompt 3.
- If the planner includes the tenant case on its own, say so and go on: step 4 then fails the same way as step 6.
- The receipt script doesn't use AI, so step 8 always works.

## What's in the folder

| Path | What it is |
|---|---|
| `app/server.mjs` | The invoices app, no dependencies. `--fixed` adds the tenant filter. |
| `TICKET.md` | The ticket the agents work from |
| `tests/seed.spec.ts` | Seed test: signed in as Acme on the invoice list. The planner and generator start from it. |
| `specs/` | Where the planner saves plans |
| `.claude/agents/`, `.mcp.json` | Playwright's agent definitions for Claude Code, and its test MCP server |
| `CLAUDE.md`, `.claude/settings.json` | Rules the agents load (black box, plan from the ticket, expected results from the ticket) and the permission deny on `app/` |
| `reference/` | Fallback plans and tests |
| `scripts/receipt.mjs` | Records the video receipt with `page.screencast` (chapters, action highlights) |
| `scripts/reset.mjs` | Removes what the agents wrote last time (keeps the seed) |
| `scripts/verify.mjs` | Checks the lab without the AI part |

## Troubleshooting

- **PowerShell: "npx.ps1 cannot be loaded because running scripts is disabled":** use `npm.cmd` and `npx.cmd` (for example `npx.cmd playwright install ffmpeg`), or allow scripts for your user with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.
- **Port 3100 in use:** set `PORT` (PowerShell: `$env:PORT=3200; npm start`) and use the same value for `npm test`.
- **"Executable doesn't exist ... ffmpeg":** run `npx playwright install ffmpeg`.
- **"Chromium distribution 'chrome' is not found":** install Google Chrome, or run `npx playwright install chromium` and remove `channel: 'chrome'` from `playwright.config.ts`.
- **Claude Code doesn't list the playwright-test agents:** it was opened in another folder. Open it in `qa-01-ai-agents-find-a-bug`.
- **`npm test` passes when it should fail:** a fixed server is still running on 3100. Stop it and run `npm start`.

## Verified

November 15, 2026, Playwright 1.65.1, `npm run verify` 4/4 PASS on both machines:

- Windows 11 (Windows laptop), Node 24, Google Chrome: buggy app 2 passed, 1 failed in 3.2 s; fixed app 3/3 in 2.9 s; receipt 1.7 MB, recorded in 18.8 s. Details in `recorded-run.md`.
- Linux (cloud sandbox), Node 22, Chrome for Testing 153: buggy app 2 passed, 1 failed in 3.2 s; fixed app 3/3 in 2.8 s; receipt 19.1 s video, 1280x720, 1.6 MB.

The live agent steps (3 to 7) need Claude Code and are not part of `npm run verify`.
