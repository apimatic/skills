# Example Billing: Reliability

Repeatable writes, caching and race conditions. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 6.5 Make writes safe to repeat

Variant: `an idempotency key the provider documents`.

- For `createSubscription`: A write repeated with the same Idempotency-Key within 24 hours returns the first response and changes nothing. *(stated; docs `content/guides/lists-and-errors.md`; `6.5.1`)*
  - header: Idempotency-Key
  - remembered for: 24 hours
