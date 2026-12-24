// purpose: Read-only checks the agent runs: "whoami" proves the key and the environment.
// usage: npx tsx scripts/inspect.ts whoami
import { billingClient } from "../templates/client.js";

const [command] = process.argv.slice(2);
if (command !== "whoami") {
  console.error("usage: inspect.ts whoami");
  process.exit(1);
}
try {
  const page = await billingClient().customers.listCustomers({ limit: 1 });
  console.log(`ok: ${process.env.EXAMPLE_BILLING_ENV ?? "sandbox"}, ${page.data.length} customer read`);
} catch (err) {
  console.error("failed:", err instanceof Error ? err.message : err);
  process.exit(1);
}
