# Test agents in this lab

- The app under test is a black box. Never read, search or list `app/`;
  test only through the browser at the base URL. The ticket and the seed
  test are the only inputs.
- Test plans cover the acceptance criteria in TICKET.md: one scenario per
  criterion, phrased as the criterion is written. Do not add scenarios for
  behavior the ticket does not state, and do not infer requirements from
  what the app does.
- Expected results come from the ticket. If the app behaves differently,
  the plan and the tests still say what the ticket says.
- Save plans in specs/. Start every scenario from tests/seed.spec.ts.
