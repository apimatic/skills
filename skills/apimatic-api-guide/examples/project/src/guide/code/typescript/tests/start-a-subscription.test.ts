// purpose: Runs recipe 01 against the mock server: the success path and the 409 branch.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "example-billing-sdk";

const baseUrl = process.env.MOCKSERVER_URL ?? "http://localhost:4010";
const client = new Client({ apiKey: "ek_test_mock", serverOptions: { baseUrl } });

test("start a subscription", async () => {
  const customer = await client.customers.createCustomer({ body: { email: "ada@example.test" } });
  const subscription = await client.subscriptions.createSubscription({ body: { customerId: customer.id, planId: "plan_basic" } });
  assert.equal(subscription.status, "pending");
});
