---
title: Moving from Ledgerly
---

# Moving from Ledgerly

Ledgerly is an older billing tool. This page moves its plans and subscriptions into Example Billing. It needs a Ledgerly export key and an Example Billing API key.

## Read from Ledgerly

1. Read the plans: `GET https://<your-ledgerly-site>/export/plans` with the header `X-Export-Key`. Each plan has `id`, `name`, `amount` (in cents) and `currency`.
2. Read the subscriptions: `GET https://<your-ledgerly-site>/export/subscriptions`. A page holds 50; pass the `next_cursor` of one page as `cursor` to get the next, until `next_cursor` is null.

## Map Ledgerly to Example Billing

| Ledgerly | Example Billing |
|---|---|
| Plan `amount` (cents) and `currency` | The plan's price for that currency |
| Subscription `customer_ref` | Subscription `customer_id` |
| Subscription `plan_id` | Subscription `plan_id`: the plan it was mapped to |

## Write to Example Billing

1. For each plan, add its price first, with the plan prices endpoint: a subscription in a currency the plan has no price for is refused.
2. Then create each subscription.
3. Keep a map of Ledgerly subscription ids to Example Billing ones, so a second run skips those already moved.
