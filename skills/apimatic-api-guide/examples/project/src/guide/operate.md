# Example Billing: Operate

Provider status, debugging, rotating and removing credentials, usage and cost. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 10.3 Know if the provider is down

Variant: `a status page with a machine-readable feed`.

- The status page lists the API, the dashboard and webhook delivery, with a feed at /history.rss. *(stated; web https://status.example-billing.test, read 2026-12-24; `10.3.1`)*

## 10.4 Debug production problems

Variant: `request ids in responses`.

- Quote the request_id of the failed call when contacting support. *(stated; docs `content/guides/lists-and-errors.md`; `10.4.1`)*

## 10.6 Rotate, revoke or remove an integration

Variant: `rotate a key`.

- To rotate the key, create a new one, store it, deploy, then delete the old one in the dashboard. *(authored; provider, 2026-12-24; `10.6.1`)*

## 10.7 Track usage and cost

Variant: `the dashboard only`.

- Usage and fees are shown in the dashboard under Reports; the API has no usage operation. *(stated; web https://example-billing.test/pricing, read 2026-12-24; `10.7.1`)*
