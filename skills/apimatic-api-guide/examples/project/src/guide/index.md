# Example Billing: API guide

30 facts about Example Billing beyond its request and response contracts, 1 recipe and 1 host adapter.

- Open the file of the stage the work is in, not the whole folder.
- Write every call with the SDK this plugin bundles, also in an example or in the answer to a question, never with the provider's own client library or raw HTTP. Its names are in the SDK map: do not write them from memory. When the project already uses another client, say so and ask before mixing the two.
- A rule about one operation is in `business-rules/`, and the contract of each operation is in the SDK map. This folder does not repeat them.
- Each line ends with its evidence (`stated` by a source, `observed` in a sandbox call, `both`, `authored` by the provider, or `pattern`, a practice this guide recommends that the provider does not state), its sources and its id.

| ID | Item | Variant | File | Records | Evidence |
|---|---|---|---|---|---|
| 1.4 | Pricing, terms and region | a share of each transaction | `decide.md` | 1 | 1 stated |
| 2.1 | Domain model | resources that move through states | `domain.md` | 1 | 1 stated |
| 3.1 | Which credential, and where to get it | static bearer token | `access.md` | 1 | 1 stated |
| 3.2 | Environments | sandbox and production on different hosts | `access.md` | 1 | 1 both |
| 3.4 | Public and secret credentials | server-only | `access.md` | 1 | 1 stated |
| 3.6 | Collect secrets from the user safely | the user stores the secret | `access.md` | 1 | 1 authored |
| 5.4 | Check generated code before running it | type-check, then the mock server | `testing.md` | 1 | 1 pattern |
| 5.5 | Base URL, gateway and auth header | direct to the provider | `calls.md` | 1 | 1 stated |
| 6.1 | Parse the response shape | a list envelope, the bare resource | `responses.md` | 1 | 1 stated |
| 6.2 | Page through lists | cursor | `responses.md` | 1 | 1 both |
| 6.3 | Recover from errors | a provider envelope with a code | `responses.md` | 1 | 1 stated |
| 6.4 | Respect rate limits and retry | a fixed window per key | `responses.md` | 1 | 1 stated |
| 6.5 | Make writes safe to repeat | an idempotency key the provider documents | `reliability.md` | 1 | 1 stated |
| 7.1 | Sequence several calls |  | `recipes/` | 1 |  |
| 7.2 | Receive and verify webhooks | an HMAC over the raw body with a shared secret | `events.md` | 1 | 1 stated |
| 7.3 | Event types, ordering and retries | delivered at least once, unordered | `events.md` | 1 | 1 stated |
| 7.9 | Go beyond the first use case |  | `decide.md` | 2 | 1 stated, 1 authored |
| 8.1 | Use valid test data | fixed test values | `testing.md` | 1 | 1 stated |
| 8.3 | Write automated tests | tests against the mock server | `testing.md` | 1 | 1 authored |
| 8.4 | Try a real call | a read-only first call | `testing.md` | 1 | 1 observed |
| 9.1 | Switch to live keys safely | a key change only | `go-live.md` | 1 | 1 authored |
| 9.2 | Production variables and domains | one table of variables | `go-live.md` | 1 | 1 authored |
| 10.1 | Notice changes and deprecations | a dated changelog page | `operate.md` | 1 | 1 stated |
| 10.3 | Know if the provider is down | a status page with a machine-readable feed | `operate.md` | 1 | 1 stated |
| 10.4 | Debug production problems | request ids in responses | `operate.md` | 1 | 1 stated |
| 10.6 | Rotate, revoke or remove an integration | rotate a key | `operate.md` | 1 | 1 authored |
| 10.7 | Track usage and cost | the dashboard only | `operate.md` | 1 | 1 stated |
| 11.2 | Ask the user for business inputs | inputs asked once | `working-rules.md` | 1 | 1 authored |
| 11.4 | Avoid known mistakes | rules taken from the provider's docs | `working-rules.md` | 1 | 1 stated |
| 12.6 | Chain operations at run time | fixed scripts for set jobs | `working-rules.md` | 1 | 1 authored |

## Recipes

| Recipe | Goal | Built |
|---|---|---|
| `recipes/01-start-a-subscription.md` | Start a subscription for a customer and give access once it is paid | by default |

## Host adapters

- `adapters/acme-cloud.md`

## Code

Templates, scripts and tests are in the guide skill of each language: TypeScript.
