# Prompts

Paste these into Claude Code, opened in this folder. Same text as the steps in the README.

## 1. Plan (planner agent)

```
Use the playwright-test-planner agent to plan tests for the invoice list in TICKET.md. Use tests/seed.spec.ts. Save the plan as specs/invoice-list.md.
```

## Review: the scenario to add to the plan

Paste into `specs/invoice-list.md` if the plan has no scenario for another organization's invoices. Also in `reference/specs/invoice-list.reviewed.md`.

```
## 3. Only the signed-in organization's invoices
Steps: signed in as Acme, read the invoice numbers on every page.
Expected: every number starts with "ACM-". No Globex invoice ("GLX-") on any page.
```

## 2. Generate (generator agent)

```
Use the playwright-test-generator agent to write tests for every scenario in specs/invoice-list.md.
```

Then `npm test`.

## 3. Heal (healer agent)

```
Use the playwright-test-healer agent to fix the failing test.
```

## 4. Undo the healer's change

```
Undo that change. The test is correct and the app has a bug. Leave the test failing.
```
