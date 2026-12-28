# Blind run: recipe 01, TypeScript (an invented example)

- Agent: a fresh session of a coding agent, with the plugin installed and an empty Express project. It saw no file of this project.
- Request: "Let my users subscribe to the Basic plan and unlock the app once they have paid."

## What it opened, in order

1. `skills/example-billing-index/SKILL.md`
2. `api-guide/index.md`
3. `api-guide/recipes/01-start-a-subscription.md`
4. `skills/typescript/typescript-example-billing-guide/SKILL.md`, then `templates/client.ts`
5. `api-guide/events.md`, `api-guide/access.md`

## What it asked the user

- Which plan to sell and in which currency. Answered: Basic, USD.
- To store the key as `EXAMPLE_BILLING_API_KEY` in the project's secret store. It did not ask for the value.

## Checks made after the run

- Raw HTTP calls to the provider in the code: none; every call goes through `example-billing-sdk`.
- Type-check: passed.
- The mock server's request list: `createCustomer`, then `createSubscription`; no 418.
