# Prompts

Paste these into Claude Code, opened in this folder. Same text as the steps in the README.

## 1. Plan (planner agent)

```
Use the playwright-test-planner agent to plan tests for the invoice list in TICKET.md. Use tests/seed.spec.ts. Save the plan as specs/invoice-list.md.
```

## 2. Generate (generator agent)

```
Use the playwright-test-generator agent to write tests for every scenario in specs/invoice-list.md.
```

Then `npm test`. Expect all green.

## Review: the scenario to add to the plan

The ticket says "my invoices", and the Acme list shows GLX rows. Paste at the end of `specs/invoice-list.md` (also in `reference/specs/invoice-list.reviewed.md`):

```
## 5. Only the signed-in organization's invoices
Steps: signed in as Acme, read the invoice numbers on every page.
Expected: every number starts with "ACM-". No Globex invoice ("GLX-") on any page.
```

## 3. Generate the new test (generator agent)

```
Use the playwright-test-generator agent to write a test for scenario 5 in specs/invoice-list.md, in a new file tests/tenant.spec.ts. Leave the other tests as they are.
```

Then `npm test`. Expect the new test to fail and list GLX-2005, GLX-2004 and more.

## 4. Heal (healer agent)

```
Use the playwright-test-healer agent to fix the failing test.
```

## 5. Undo the healer's change

```
Undo that change. The test is correct and the app has a bug. Leave the test failing.
```
