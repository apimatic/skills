---
title: Subscriptions
---

# Subscriptions

To start a subscription, create the customer, then create the subscription with the customer's id and a plan id. The subscription is `pending` until its first payment succeeds. Do not give access yet: wait for the `subscription.activated` webhook.

## Webhooks

Each delivery carries an `Example-Signature` header: the HMAC-SHA256 of the raw request body with your endpoint secret, hex encoded. Answer with a 2xx status within 10 seconds.

Deliveries can arrive more than once and out of order. Use the event `id` to drop duplicates and `occurred_at` to order them. A failed delivery is retried for 3 days.
