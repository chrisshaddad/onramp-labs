# Invoice list (INV-142) - test plan, as drafted

Fallback: a plan like the one the planner drafts from TICKET.md and the seed, one scenario per criterion.
Notice what it never checks: whose invoices are on the list. The ticket never says "only mine".

## Setup
Seed: tests/seed.spec.ts (signed in as Acme, on /invoices).

## 1. The list shows my invoices
Steps: open the invoice list.
Expected: the signed-in user's invoices are listed (ACM-1007 is on page 1).

## 2. Newest first, by issue date
Steps: open the invoice list.
Expected: the Issued dates are in descending order.

## 3. 5 invoices per page, with "Next page" and "Previous page" links
Steps: open the list; click "Next page", then "Previous page".
Expected: 5 rows per page; "Page 2 of N", then "Page 1 of N".

## 4. A "Page X of Y" indicator
Steps: open the invoice list.
Expected: the indicator reads "Page 1 of Y", and Y matches the number of pages.
