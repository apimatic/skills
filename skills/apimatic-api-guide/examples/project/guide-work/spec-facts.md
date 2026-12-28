# Example Billing: what the API definition states

Written by `guide.mjs facts`. Use it to decide which items apply and which variant, and as a pointer to where a rule is stated.
A fact here is not a record: write the record, with a `spec` source and an exact quote from the file, or an `sdk` source.

## spec/openapi.yaml

- Format: OpenAPI 3.0.3. Title: Example Billing. `info.version`: 1.0.0.
- Operations: 4 (2 GET, 2 POST). Writes (not GET, HEAD or OPTIONS): 2.

### Servers and environments (items 3.2, 5.5)

- `https://sandbox.api.example-billing.test`: Sandbox. Test keys only; no money moves.
- `https://api.example-billing.test`: Production.
- **Check the SDK:** the definition lists several servers and has no `x-server-configuration`. The SDK may then have no setting that selects an environment. If it has none, that is a fault of the definition (`references/sdk-check.md`).

### Credentials and scopes (items 3.1, 3.3, 3.4)

- `apiKey`: http scheme `bearer`. An API key from Settings > API keys. Test keys start with ek_test_ and live keys with ek_live_.
- Default requirement: apiKey.

### Version (item 5.3)

- Version in the path: none. Version headers: none.

### Deprecations (items 10.1, 10.2)

- Operations marked deprecated: 0. Parameters marked deprecated: 0. Marks inside schemas (fields, values): 0.

### Lists and paging (item 6.2)

- Query parameters that look like paging or ordering, with the number of operations that take them: `after` (1), `limit` (1).

### Errors and limits (items 6.3, 6.4)

- Error statuses declared, with the number of operations: `404` (1), `409` (1), `422` (1), `429` (1).
- Error body schemas: `Error` (4). Error media types: `application/json` (4).
- Limit headers on responses: `Retry-After` (1).

### Repeatable writes (item 6.5)

- Idempotency headers, with the number of operations that take them: `Idempotency-Key` (1).

### Bodies and streams (items 5.1, 6.1)

- Request media types: `application/json` (2). Success media types: `application/json` (4).

### Webhooks and callbacks (items 7.2, 7.3)

- Webhooks declared: 1: `subscription.activated`.

### Areas and operations

- Areas (tags), with the number of operations: `Customers` (2), `Subscriptions` (2).

Name an operation in a record or a recipe by the first column.

| Name | Route | Summary |
|---|---|---|
| `listCustomers` | `GET /customers` | List customers |
| `createCustomer` | `POST /customers` | Create a customer |
| `createSubscription` | `POST /subscriptions` | Create a subscription |
| `getSubscription` | `GET /subscriptions/{id}` | Get a subscription |

