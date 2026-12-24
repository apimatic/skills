# Example Billing: API guide

31 facts about Example Billing beyond its request and response contracts, 1 recipe and 1 host adapter. Of the 48 items, 34 apply, 14 do not.

- Open the file of the stage the work is in, not the whole folder.
- A rule about one operation is in `business-rules/`, and the contract of each operation is in the SDK map. This folder does not repeat them.
- Each line ends with its evidence (`stated` by a source, `observed` in a sandbox call, `both`, `authored` by the provider, or `pattern`, a practice this guide recommends that the provider does not state), its sources and its id.

| ID | Item | Applies | Variant | File | Records | Evidence |
|---|---|---|---|---|---|---|
| 1.4 | Pricing, terms and region | yes | a share of each transaction | `decide.md` | 1 | 1 stated |
| 2.1 | Domain model | yes | resources that move through states | `domain.md` | 1 | 1 stated |
| 2.2 | Shape of the user's own data | no: the account has no setup that changes what calls return |  |  |  |  |
| 2.3 | Surface map | no: the provider has one API and no client library |  |  |  |  |
| 3.1 | Which credential, and where to get it | yes | static bearer token | `access.md` | 1 | 1 stated |
| 3.2 | Environments | yes | sandbox and production on different hosts | `access.md` | 1 | 1 both |
| 3.3 | Least-privilege scopes | no: an API key has full access to the account; there are no scopes |  |  |  |  |
| 3.4 | Public and secret credentials | yes | server-only | `access.md` | 1 | 1 stated |
| 3.6 | Collect secrets from the user safely | yes | the user stores the secret | `access.md` | 1 | 1 authored |
| 5.1 | Build a correct request | yes |  | carried by the SDK map and business-rules/ | 0 |  |
| 5.3 | Pin the API version | no: the API has no versions of its own |  |  |  |  |
| 5.4 | Check generated code before running it | yes | type-check, then the mock server | `testing.md` | 1 | 1 pattern |
| 5.5 | Base URL, gateway and auth header | yes | direct to the provider | `calls.md` | 1 | 1 stated |
| 6.1 | Parse the response shape | yes | a list envelope, the bare resource | `responses.md` | 1 | 1 stated |
| 6.2 | Page through lists | yes | cursor | `responses.md` | 1 | 1 both |
| 6.3 | Recover from errors | yes | a provider envelope with a code | `responses.md` | 1 | 1 stated |
| 6.4 | Respect rate limits and retry | yes | a fixed window per key | `responses.md` | 1 | 1 stated |
| 6.5 | Make writes safe to repeat | yes | an idempotency key the provider documents | `reliability.md` | 1 | 1 stated |
| 6.6 | Decide what to cache and how fresh it must be | no: the recipe reads each resource once; nothing is cached |  |  |  |  |
| 6.7 | Avoid race conditions | no: the only ordering concern is event order, which item 7.3 covers |  |  |  |  |
| 7.1 | Sequence several calls | yes |  | `recipes/` | 1 |  |
| 7.2 | Receive and verify webhooks | yes | an HMAC over the raw body with a shared secret | `events.md` | 1 | 1 stated |
| 7.3 | Event types, ordering and retries | yes | delivered at least once, unordered | `events.md` | 1 | 1 stated |
| 7.4 | Wire provider UI | no: the provider ships nothing the end user sees |  |  |  |  |
| 7.5 | Create configuration objects | no: plans exist in every account; nothing has to be created first |  |  |  |  |
| 7.6 | Store locally or read from the provider | no: the app keeps only the subscription id |  |  |  |  |
| 7.7 | Gate features by plan or role | no: access follows one status, which the recipe states |  |  |  |  |
| 7.8 | Reuse working code | yes |  | carried by the code folder of each language | 0 |  |
| 7.9 | Go beyond the first use case | yes |  | `decide.md` | 2 | 1 stated, 1 authored |
| 8.1 | Use valid test data | yes | fixed test values | `testing.md` | 1 | 1 stated |
| 8.2 | Trigger events on demand | no: the docs name no way to send a test event |  |  |  |  |
| 8.3 | Write automated tests | yes | tests against the mock server | `testing.md` | 1 | 1 authored |
| 8.4 | Try a real call | yes | a read-only first call | `testing.md` | 1 | 1 observed |
| 9.1 | Switch to live keys safely | yes | a key change only | `go-live.md` | 1 | 1 authored |
| 9.2 | Production variables and domains | yes | one table of variables | `go-live.md` | 1 | 1 authored |
| 9.3 | Pass provider review | no: the provider reviews nothing before production use |  |  |  |  |
| 10.1 | Notice changes and deprecations | yes | a dated changelog page | `operate.md` | 1 | 1 stated |
| 10.2 | Migrate versions | no: the API has one version and no published migration |  |  |  |  |
| 10.3 | Know if the provider is down | yes | a status page with a machine-readable feed | `operate.md` | 1 | 1 stated |
| 10.4 | Debug production problems | yes | request ids in responses | `operate.md` | 1 | 1 stated |
| 10.6 | Rotate, revoke or remove an integration | yes | rotate a key | `operate.md` | 1 | 1 authored |
| 10.7 | Track usage and cost | yes | the dashboard only | `operate.md` | 1 | 1 stated |
| 11.1 | Stop and ask before writes and destructive actions | yes | actions that need the user's yes | `working-rules.md` | 1 | 1 authored |
| 11.2 | Ask the user for business inputs | yes | inputs asked once | `working-rules.md` | 1 | 1 authored |
| 11.3 | Tell the user the right thing | no: no step needs a fixed message beyond the secret request of item 3.6 |  |  |  |  |
| 11.4 | Avoid known mistakes | yes | rules taken from the provider's docs | `working-rules.md` | 1 | 1 stated |
| 11.7 | Follow SDK conventions | yes |  | carried by the SDK skills of each language | 0 |  |
| 12.6 | Chain operations at run time | yes | fixed scripts for set jobs | `working-rules.md` | 1 | 1 authored |

## Recipes

| Recipe | Goal | Built |
|---|---|---|
| `recipes/01-start-a-subscription.md` | Start a subscription for a customer and give access once it is paid | by default |

## Host adapters

- `adapters/acme-cloud.md`

## Code

Templates, scripts and tests are in the guide skill of each language: TypeScript.
