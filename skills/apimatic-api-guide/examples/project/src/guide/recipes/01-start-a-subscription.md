# Start a subscription

**Goal:** Start a subscription for a customer and give access once it is paid.

**When to use:** The user wants to charge a customer on a recurring plan.

**Built:** every time, as part of setup.

## Inputs

- plan id (ask the user): ask which plan to sell
- customer email (read from configuration): the signed-in user's email

**Permissions:** none beyond the credential.

## Steps

1. `POST /customers` (`createCustomer`): Create the customer.
   - `email` ← config: the signed-in user's email
   - Worked when: 201 with the customer's id.
   - If it fails: On 422 show the message to the user; do not retry.
2. `POST /subscriptions` (`createSubscription`): Create the subscription for that customer.
   - `customer_id` ← step 1: id
   - `plan_id` ← user: plan id
   - `Idempotency-Key` ← fixed: one value per customer and plan
   - Worked when: 201 with status pending.
   - If it fails: On 409 read the existing subscription; on an unknown result repeat with the same Idempotency-Key.
3. Wait for the first payment.
   - Outside the API: Receive the subscription.activated webhook and verify its signature.
   - Worked when: the handler records the event id and sets the subscription active.
4. `GET /subscriptions/{id}` (`getSubscription`): Confirm the status before giving access.
   - `id` ← step 2: id
   - Worked when: status is active.
   - If it fails: On 404 stop and show the request_id.
   - Tested in the sandbox only: the mock server cannot show this step.

**Done when:** The customer has access and the subscription's status is active.

## Code

- TypeScript: `templates/client.ts`, `templates/subscriptions.ts`, `tests/start-a-subscription.test.ts`

*(stated; docs `content/guides/subscriptions.md`)*
