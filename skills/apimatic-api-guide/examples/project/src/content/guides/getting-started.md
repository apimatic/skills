---
title: Getting started
---

# Getting started

## Keys

Create an API key under Settings > API keys. An API key has full access to the account. Test keys start with `ek_test_` and live keys with `ek_live_`. A key is shown once, when it is created.

Keep keys on your server; never put one in a browser or a mobile app.

## Environments

There are two hosts. A test key works only against the sandbox host, and a live key only against the production host. A key sent to the other host gets `401` with the code `invalid_api_key`. The two hosts share no data.

In the sandbox, the card `4000 0000 0000 0002` is always declined.
