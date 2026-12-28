# Example Billing: Access

Credentials, environments, permissions and how secrets are handled. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 3.1 Which credential, and where to get it

Variant: `static bearer token`.

- The account owner creates the API key in the dashboard under Settings > API keys; it is shown once. *(stated; spec `spec/openapi.yaml`; docs `content/guides/getting-started.md`; `3.1.1`)*
  - created by: the account owner
  - format: ek_test_ for the sandbox, ek_live_ for production
  - sdk variable: EXAMPLE_BILLING_API_KEY

## 3.2 Environments

Variant: `sandbox and production on different hosts`.

- A test key works only on the sandbox host and a live key only on the production host; the two share no data. *(both; docs `content/guides/getting-started.md`; sandbox call `listCustomers`, 2026-12-24; `3.2.1`)*

  | Environment | Host | Key prefix |
  |---|---|---|
  | sandbox | sandbox.api.example-billing.test | ek_test_ |
  | production | api.example-billing.test | ek_live_ |

  - wrong host: 401 invalid_api_key

## 3.4 Public and secret credentials

Variant: `server-only`.

- Every credential is server-only: the API key never goes into a browser bundle, a mobile app, a log or the chat. *(stated; docs `content/guides/getting-started.md`; `3.4.1`)*

## 3.6 Collect secrets from the user safely

Variant: `the user stores the secret`.

- Ask the user to store the key as EXAMPLE_BILLING_API_KEY in the project's secret store, and never to paste it into the chat. *(authored; provider, 2026-12-24; `3.6.1`)*
  - if pasted: tell the user to delete that key in the dashboard and create a new one
