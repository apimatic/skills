# Records, recipes and the files they make

You write records, an answer per item, and recipe files. `guide.mjs write` turns them into `src/guide/`. Never edit a file in `src/guide/` by hand, except the code folders under `src/guide/code/`.

## The answer per item

`guide-work/applies.jsonl` holds one JSON object per line, one line for each item `guide.mjs items` lists:

```json
{"item": "6.2", "applies": "yes"}
{"item": "7.4", "applies": "no", "reason": "the provider ships nothing the end user sees"}
{"item": "9.3", "applies": "unknown", "question": "Is anything reviewed before an account can go live?"}
```

- `yes`: the item needs at least one record (item 7.1: at least one recipe). Items another part of the plugin carries (5.1, 7.8, 11.7) need none.
- `no`: give the reason in one line. It is not published: the plugin lists only what the guide holds, and never says that something is absent or was not produced. The reason is for the next author and for your report. When an agent has to know that the API lacks something (no sandbox, no idempotency key), the item applies: answer `yes` and state it in a record.
- `unknown`: give the question for the provider. `check` refuses an unknown item unless it runs with `--draft`.

## The record

One JSON object per line in `guide-work/records/<any name>.jsonl`. One record states one fact.

```json
{"item": "6.2", "variant": "cursor", "scope": ["api"], "statement": "Lists return 50 items by default and 200 at most, newest first; pass next_cursor as after until it is null", "fields": {"default_page_size": 50, "max_page_size": 200, "end_signal": "next_cursor is null"}, "evidence": "both", "sources": [{"kind": "docs", "path": "content/guides/lists-and-errors.md", "line": null, "quote": "List endpoints return up to 200 items per page; the default is 50."}, {"kind": "live", "environment": "sandbox", "operation": "listCustomers", "status": 200, "date": "2026-12-24", "evidence": "guide-work/live/list-customers-limit-1.json"}], "conflict": null}
```

| Field | What it holds |
|---|---|
| `id` | Leave it out. `write` gives each new record `<item>.<n>` and saves it. Never change or reuse one |
| `item` | The item id the fact answers |
| `variant` | The variant's name, in the words of the item card; a list of names when several apply at once; `null` when the card has none or none fits |
| `scope` | `["api"]` for a fact about the whole API; names of operations, as `guide-work/spec-facts.md` lists them, when it holds for those only; `["host:<name>"]` for a fact about one host, which goes to `adapters/<name>.md` |
| `statement` | The fact as one sentence on one line, at most 600 characters, written for an agent that will act on it |
| `fields` | Optional: leave it out, or give `null`, when the record has none. The keys the item card lists under "Must state". A value is text, a number, a list, or an object. A key named `table` or ending in `_table` holds `{"columns": [...], "rows": [[...]]}`; a key named `example` or ending in `_example` holds `{"lang": "ts", "code": "..."}` |
| `evidence` | `stated` (a spec, docs, web or sdk source says it), `observed` (a sandbox call showed it), `both`, `authored` (the provider answered), or `pattern` (a practice of this guide) |
| `sources` | One or more sources; see below. Give every source that states the fact |
| `conflict` | `null`, or one line when two sources disagree: which ones, and which the record follows |
| `removed` | Only on a removed record, which keeps just `id` and this: why it was removed |

A fact about one operation that the API enforces (a refusal, a side effect, a computed value) is a business rule, not a record, when the project's definition or docs state it: it belongs to the `apimatic-business-rules` skill. A record with operations in `scope` is for a convention of the guide that only those operations follow, such as which writes take an idempotency key, or for a rule that only the provider's site states (`sources.md`, *Rules only the provider's site states*).

### Sources

| `kind` | Fields | Checked by `quotes` |
|---|---|---|
| `spec` | `path` under `spec/`, relative to `src/`; `line` or `null`; `quote` | The quote is in the file; in a JSON definition, inside one string value |
| `docs` | `path` under `content/`; `line` or `null`; `quote` | The quote is in the file |
| `web` | `url` (https); `read`, the date as `YYYY-MM-DD`; `snapshot`, the saved text of the page under `guide-work/web/`; `quote` | The quote is in the snapshot |
| `live` | `environment`, in the words of *live* in `sources.md`; `operation`, a name from the definition or `"n/a"`; `status`; `date`; `evidence`, a file under `guide-work/live/`; `approved_by` when the environment is production | The evidence file exists and holds no secret |
| `authored` | `author`; `date`; `question`, what the author was asked; `answer`, what the author said | Author, date and question are there |
| `sdk` | `path`, a file of the SDK or the plugin, relative to the plugin root. A file of the guide skill is named as it will be in the plugin, `skills/<language>/<language>-<api>-guide/...` | With `check --plugin`, a warning when the file is missing |
| `pattern` | `reason`, one line: why the guide recommends this although no source states it | The field is there |

A quote is the exact words, at most 300 characters, on one line. `...` skips words inside a quote. Markup, spacing and capitals do not matter when quotes are compared.

## The recipe

One JSON file per goal in `guide-work/recipes/<nn>-<goal>.json`, lower case with dashes. It becomes `recipes/<nn>-<goal>.md`.

```json
{
  "title": "Start a subscription",
  "goal": "Start a subscription for a customer and give access once it is paid",
  "when": "The user wants to charge a customer on a recurring plan",
  "default": true,
  "inputs": [{"name": "plan id", "from": "user", "how": "ask which plan to sell"}],
  "permissions": [],
  "steps": [
    {"operation": "createCustomer", "does": "Create the customer", "inputs": {"email": "config: the signed-in user's email"}, "check": "201 with the customer's id", "on_failure": "On 422 show the message to the user; do not retry", "mock": true},
    {"action": "Receive the subscription.activated webhook and verify its signature", "does": "Wait for the first payment", "check": "the handler records the event id"}
  ],
  "done": "The customer has access and the subscription's status is active",
  "rules": ["createSubscription.1"],
  "code": {"typescript": ["templates/client.ts", "tests/start-a-subscription.test.ts"]},
  "evidence": "stated",
  "sources": [{"kind": "docs", "path": "content/guides/subscriptions.md", "line": null, "quote": "To start a subscription, create the customer, then create the subscription"}]
}
```

| Field | What it holds |
|---|---|
| `goal`, `when`, `done` | One line each: what the user gets, when to use the recipe, and the observable result that means it worked |
| `default` | `true` when the agent builds it every time, `false` when only on the user's request |
| `inputs` | Each with `name` and `from`: `user` (ask), `fetched` (the agent looks it up) or `config`; `how` is optional |
| `permissions` | The scopes or key permissions the recipe needs; `[]` when the API has none |
| `steps` | In order. A step has `operation` (a name from the definition) or `action` (something outside the API), and always `does` and `check`. A call also has `on_failure` and `mock`: `true` when the mock server can show the step, `false` when only a sandbox can. `inputs` maps each input to where it comes from: `step <n>: <value>`, `user: ...`, `fetched: ...`, `config: ...` or `fixed: ...` |
| `rules` | Ids of the business rules its operations carry, when `src/rules/` exists |
| `records` | Optional. Ids of the guide's records whose `scope` names one of its operations |
| `code` | Per language, the code files under `src/guide/code/<language>/` that implement it |
| `evidence`, `sources` | As on a record. A recipe that was run in the sandbox has a `live` source |

Every recipe is named by one item 7.9 record, in `fields.recipe`, and every such record names a recipe that exists. One more item 7.9 record carries `fields.not_served`, the goals the API cannot serve: a list of `{"goal": what the user wants, "instead": the nearest thing the API supports}`, or of sentences that say both. When you found none, write no such record, and add `"nothing_unserved": "<how you looked>"` to the item 7.9 line of `applies.jsonl`.

## What `write` makes

| File under `src/guide/` | From |
|---|---|
| `index.md` | Every item with its answer, variant, file, record count and evidence; the recipes; the adapters |
| `decide.md`, `domain.md`, `access.md`, `calls.md`, `responses.md`, `reliability.md`, `events.md`, `frontend.md`, `data.md`, `testing.md`, `go-live.md`, `operate.md`, `working-rules.md` | The records of the items each one holds (`guide.mjs items` shows the home of each item). A file with no record is not written |
| `adapters/<host>.md` | The records with `scope` `["host:<host>"]` |
| `recipes/<nn>-<goal>.md` | The recipe files |

Each record becomes one line: the statement, then its evidence, its sources and its id, with the fields beneath it.

## The code review and the blind runs

`guide-work/code-review.jsonl` holds one line per record and language, as *The code against the records* in `recipes-and-code.md` gives it, and `guide-work/blind-tests.jsonl` one line per blind run, in the two forms of `blind-tests.md`. Both are working files: nothing of them is published. `check --final` requires both to be complete and current.

## Sizes

Sizes are estimates: characters divided by four.

| File | Limit, in tokens | What happens over the limit |
|---|---|---|
| A file of `src/guide/` | 4,000 | `write` splits it by item, into `<file>-<item>.md`, and leaves a short list in its place |
| A recipe | 2,500 | A warning: split the goal into two recipes |
| An adapter | 2,000 | A warning: keep only what is specific to the host |
| The `SKILL.md` of a guide skill | 5,000 | A warning from `assemble`: shorten the records of items 11.2, 11.3, 11.4 and 12.6 |
| A skill description | 1,024 characters | `assemble` writes a shorter one |

A code file has no limit, and an agent reads only the files a recipe names. Keep one job per file.
