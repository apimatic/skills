# Example Billing: Events and webhooks

Verifying deliveries, the event catalog, ordering and retries. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 7.2 Receive and verify webhooks

Variant: `an HMAC over the raw body with a shared secret`.

- Each delivery carries Example-Signature, the hex HMAC-SHA256 of the raw body with the endpoint secret; answer 2xx within 10 seconds. *(stated; docs `content/guides/subscriptions.md`; `7.2.1`)*
  - header: Example-Signature
  - algorithm: HMAC-SHA256, hex
  - signed: the raw request body
  - reply within: 10 seconds

## 7.3 Event types, ordering and retries

Variant: `delivered at least once, unordered`.

- Deliveries can repeat and arrive out of order: drop duplicates on the event id, order by occurred_at; a failed delivery is retried for 3 days. *(stated; docs `content/guides/subscriptions.md`; `7.3.1`)*

  | Event | Sent when | What the app does |
  |---|---|---|
  | subscription.activated | the first payment succeeds | give the customer access |

