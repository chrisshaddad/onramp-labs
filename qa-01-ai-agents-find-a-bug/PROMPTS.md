# Prompts

Paste these into Claude Code, opened in this folder. Same text as the steps in the README.

## 1. Plan (planner agent)

```
Use the playwright-test-planner agent to plan tests for the invoice list in TICKET.md. Use tests/seed.spec.ts. Save the plan as specs/invoice-list.md.
```

## Review: edit the plan

Read `specs/invoice-list.md` and change at least one thing before any test exists. If the plan has no scenario about other organizations, paste this at the end (also in `reference/specs/invoice-list.reviewed.md`):

```
## 5. Only the signed-in organization's invoices
Steps: signed in as Acme, read the invoice numbers on every page.
Expected: every number starts with "ACM-". No Globex invoice ("GLX-") on any page.
```

## 2. Generate (generator agent)

```
Use the playwright-test-generator agent to write tests for every scenario in specs/invoice-list.md.
```

Then `npm test`: all green. Then stop the app and start the v2 UI (`npm run start:v2`): `npm test` again, and the pagination test fails because "Next page" and "Previous page" are now "Next" and "Back".

## 3. Heal (healer agent)

```
Use the playwright-test-healer agent to fix the failing test.
```

Read its diff: it should change how the test finds the links, not what the test expects.

## 4. Only if the healer changed an expectation instead of a locator

```
Undo that change. The app renamed its pagination links; update the locators only and keep every expected result as it was.
```
