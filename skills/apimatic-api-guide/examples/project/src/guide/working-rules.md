# Example Billing: Working rules

How an agent works with this API: when to stop and ask, inputs to ask for, fixed messages, rules and scripts. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 11.1 Stop and ask before writes and destructive actions

Variant: `actions that need the user's yes`.

- Ask the user before any call with a live key that creates, changes or cancels something. *(authored; provider, 2026-12-24; `11.1.1`)*
  - needs a yes:
    - creating a subscription with a live key
    - cancelling a subscription

## 11.2 Ask the user for business inputs

Variant: `inputs asked once`.

- Ask the user which plan to sell and in which currency before creating anything. *(authored; provider, 2026-12-24; `11.2.1`)*

## 11.4 Avoid known mistakes

Variant: `rules taken from the provider's docs`.

- Do not give access when the subscription is created; wait for the subscription.activated webhook. *(stated; docs `content/guides/subscriptions.md`; `11.4.1`)*

## 12.6 Chain operations at run time

Variant: `fixed scripts for set jobs`.

- Run scripts/inspect.ts whoami first; it only reads, takes the key from the environment and exits with an error when the call fails. *(authored; provider, 2026-12-24; `12.6.1`)*
