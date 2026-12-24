# Example Billing: Responses

Response shapes, paging, errors and limits of the API as a whole. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 6.1 Parse the response shape

Variant: `a list envelope`, `the bare resource`.

- Amounts are integers in the currency's smallest unit, so 1900 is 19.00 USD. *(stated; docs `content/guides/lists-and-errors.md`; `6.1.1`)*

## 6.2 Page through lists

Variant: `cursor`.

- Lists return 50 items by default and 200 at most, newest first; pass next_cursor as after until it is null. *(both; docs `content/guides/lists-and-errors.md`; sandbox call `listCustomers`, 2026-12-24; `6.2.1`)*
  - default page size: 50
  - max page size: 200
  - default order: created_at, newest first
  - end signal: next_cursor is null

## 6.3 Recover from errors

Variant: `a provider envelope with a code`.

- Every error body has a code, a message and a request_id; log the request_id with every failure. *(stated; docs `content/guides/lists-and-errors.md`; `6.3.1`)*

  | Code | Meaning | What the app does |
  |---|---|---|
  | invalid_api_key | the key is missing, revoked or for the other host | stop calling and tell the owner the key needs renewal; never grant access |


## 6.4 Respect rate limits and retry

Variant: `a fixed window per key`.

- Requests are limited to 100 per minute per key; over the limit the API answers 429 with Retry-After in seconds. *(stated; docs `content/guides/lists-and-errors.md`; `6.4.1`)*
  - limit: 100 requests per minute per key
  - header: Retry-After
