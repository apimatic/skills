// purpose: Builds the one SDK client the app uses, on the server only.
import { Client, ServerEnvironment } from "example-billing-sdk";

const env = process.env.EXAMPLE_BILLING_ENV === "production" ? ServerEnvironment.Production : ServerEnvironment.Sandbox;

export function billingClient(): Client {
  const apiKey = process.env.EXAMPLE_BILLING_API_KEY;
  if (!apiKey) throw new Error("EXAMPLE_BILLING_API_KEY is not set");
  return new Client({ serverEnvironment: env, apiKey });
}
