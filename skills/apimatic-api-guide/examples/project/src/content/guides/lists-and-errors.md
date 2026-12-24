---
title: Lists and errors
---

# Lists and errors

## Lists

List endpoints return up to 200 items per page; the default is 50. Results are ordered by `created_at`, newest first. Pass the `next_cursor` of one page as `after` to get the next. When `next_cursor` is null, there are no more pages.

## Errors

Every error body has a `code`, a `message` and a `request_id`. Quote the `request_id` when you contact support.

## Limits

Requests are limited to 100 per minute per key. Over the limit, the API answers `429` with a `Retry-After` header in seconds.

## Repeating a write

Sending the same `Idempotency-Key` header again within 24 hours returns the first response and makes no second change.

## Amounts

Amounts are integers in the currency's smallest unit: 1900 is 19.00 USD.
