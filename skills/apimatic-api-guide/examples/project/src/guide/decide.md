# Example Billing: Choose and scope

Pricing and terms, the surfaces of the API, and the goals this plugin serves. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 1.4 Pricing, terms and region

Variant: `a share of each transaction`.

- Each successful charge costs 2% of its amount, with no monthly fee; the sandbox is free. *(stated; web https://example-billing.test/pricing, read 2026-12-24; `1.4.1`)*
  - billable unit: a successful charge

## 7.9 Go beyond the first use case

- The plugin serves one goal: start a subscription for a customer and give access once it is paid. *(stated; docs `content/guides/subscriptions.md`; `7.9.1`)*
  - built: by default
- The API cannot take a one-time payment; the nearest pattern is a plan that is cancelled after its first payment. *(authored; provider, 2026-12-24; `7.9.2`)*
  - not served:
    - one-time payments
