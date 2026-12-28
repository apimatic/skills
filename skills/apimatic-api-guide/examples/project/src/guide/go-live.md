# Example Billing: Go live

Moving to production: the steps, the variables and addresses, and provider reviews. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 9.1 Switch to live keys safely

Variant: `a key change only`.

- Going live is a key change: create a live key, set EXAMPLE_BILLING_ENV to production, and register the production webhook address. *(authored; provider, 2026-12-24; `9.1.1`)*

## 9.2 Production variables and domains

Variant: `one table of variables`.

- The app reads three variables, and one address is registered at the provider. *(authored; provider, 2026-12-24; `9.2.1`)*

  | Variable | Secret | Differs per environment |
  |---|---|---|
  | EXAMPLE_BILLING_API_KEY | yes | yes |
  | EXAMPLE_BILLING_WEBHOOK_SECRET | yes | yes |
  | EXAMPLE_BILLING_ENV | no | yes |

  - addresses:
    - the webhook address, over HTTPS
