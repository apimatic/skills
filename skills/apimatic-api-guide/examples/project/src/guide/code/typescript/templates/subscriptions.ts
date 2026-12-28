// purpose: Recipe 01. Starts a subscription and gives access only after the subscription.activated webhook.
import { createHmac, timingSafeEqual } from "node:crypto";
import type { WebhookEvent } from "example-billing-sdk";
import { billingClient } from "./client.js";

// The app supplies these: where it records event ids, and who has access.
export interface AccessStore {
  /** Records the id and returns false; returns true when the id was recorded before. */
  seenEvent(eventId: string): Promise<boolean>;
  setActive(subscriptionId: string): Promise<void>;
}

// Steps 1 and 2. The key is one value per customer and plan, so a repeated call changes nothing.
export async function startSubscription(email: string, planId: string) {
  const client = billingClient();
  const customer = await client.customers.createCustomer({ body: { email } });
  return client.subscriptions.createSubscription({
    idempotencyKey: `subscribe-${customer.id}-${planId}`,
    body: { customerId: customer.id, planId },
  });
}

// Step 3. rawBody is the body as received, before any parsing. Returns the status to answer with.
export async function handleWebhook(rawBody: string, signature: string | undefined, store: AccessStore): Promise<number> {
  const secret = process.env.EXAMPLE_BILLING_WEBHOOK_SECRET;
  if (!secret) throw new Error("EXAMPLE_BILLING_WEBHOOK_SECRET is not set");
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("hex"), "utf8");
  const given = Buffer.from(signature ?? "", "utf8");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 400;
  const event = JSON.parse(rawBody) as WebhookEvent;
  if (await store.seenEvent(event.id)) return 200; // a repeated delivery
  if (event.type === "subscription.activated") await confirmActive(event.data.id, store);
  return 200;
}

// Step 4. The API is asked for the status before access is given, so the order of deliveries does not matter.
export async function confirmActive(subscriptionId: string, store: AccessStore): Promise<boolean> {
  const subscription = await billingClient().subscriptions.getSubscription(subscriptionId);
  if (subscription.status !== "active") return false;
  await store.setActive(subscriptionId);
  return true;
}
