# Invoice list (INV-142) - test plan, after review

The same plan with the case added in review. The ticket says "my invoices", which means only mine:
another organization's invoices must never appear, on any page.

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

## 5. Only the signed-in organization's invoices (added in review)
Steps: signed in as Acme, read the invoice numbers on every page.
Expected: every number starts with "ACM-". No Globex invoice ("GLX-") on any page.
