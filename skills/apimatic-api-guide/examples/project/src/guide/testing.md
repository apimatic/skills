# Example Billing: Testing

Checks before a call runs, test data, simulated events, automated tests and the first real call. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 5.4 Check generated code before running it

Variant: `type-check, then the mock server`.

- Type-check with the project's compiler, then run the recipe test against the mock server, before any call to the sandbox. *(pattern; a practice of this guide, not stated by the provider; `5.4.1`)*

## 8.1 Use valid test data

Variant: `fixed test values`.

- In the sandbox the card 4000 0000 0000 0002 is always declined. *(stated; docs `content/guides/getting-started.md`; `8.1.1`)*

## 8.3 Write automated tests

Variant: `tests against the mock server`.

- tests/start-a-subscription.test.ts runs recipe 01 against the mock server and needs no key. *(authored; provider, 2026-12-24; `8.3.1`)*

## 8.4 Try a real call

Variant: `a read-only first call`.

- For `listCustomers`: listCustomers with limit 1 is the cheapest read that proves the key and the environment. *(observed; sandbox call `listCustomers`, 2026-12-24; `8.4.1`)*
