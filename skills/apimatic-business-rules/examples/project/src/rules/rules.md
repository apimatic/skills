# Example Billing: business rules

7 rules (3 loud, 4 silent), each taken from the API definition or the docs. A loud rule makes the API refuse the request; a silent one gives a result with no error. Each line: when it applies → what the API does, then what the app must do, the source and the rule's id.

- Rules for every request: `every-request.md` (1 rule).
- Rules for jobs the API runs on its own (renewals, retries, webhooks it sends): `background.md` (1 rule).
- Rules by operation: the file below, one section per operation, headed with its route. A rule on several operations is listed under each.
- Business context, for what no one operation's rules carry (a workflow across operations, another system such as one to migrate from, the product's UI): the docs pages in `business-context/`, copied as they are and listed at the end. When the request touches what a page covers, read the page whole and plan from it, with the rules of every operation its steps call.

| Operation | File | Rules |
|---|---|---|
| `POST /subscriptions` (`createSubscription`) | `operations/subscriptions.md` | 4 |
| `POST /subscriptions/{id}/cancel` (`cancelSubscription`) | `operations/subscriptions.md` | 1 |
| `POST /plans/{plan_id}/prices` (`createPlanPrice`) | `operations/plans.md` | 1 |

| Business context page | Covers |
|---|---|
| `business-context/guides/moving-from-ledgerly.md` | Moving plans and subscriptions from Ledgerly, an older billing tool: reading its export API, the field mapping and the order of the calls |
