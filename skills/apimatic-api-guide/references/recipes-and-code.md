# Recipes, code and tests

Read `records.md` for the recipe file format. This file says where recipes come from, and how to write and check the code that goes with them.

## Recipes

A recipe takes one user goal from nothing to a result someone can observe. It names calls by the operation's name in the definition, so one recipe serves every language.

### Where a recipe comes from

1. **The project.** Look for flows the provider already wrote: pages under `src/content/` that walk through several calls (tutorials, "how to" guides, quick starts), and recipe or walkthrough files elsewhere under `src/`. Each one becomes a recipe with a `docs` source that quotes it.
2. **The provider's public site.** Integration guides and tutorials, as `web` sources.
3. **Generated, when neither has one for a goal.** List candidate goals from the domain model (item 2.1) and the areas of the definition, in business terms. Show the user the list once and let them keep, drop or add goals. For each kept goal, draft the steps from the definition: the operations, the required inputs of each, and which earlier response supplies them. Then prove the draft: run it in the sandbox when a credential exists, and give it a `live` source. With no sandbox, ask the provider to confirm the order, and give it an `authored` source. A recipe with neither is not written.

### Writing one

- The goal is what the user gets, in their words: "charge a customer every month", not "create a subscription object".
- Every input says where it comes from. A value an earlier step returned is `step <n>: <field>`; never a value typed into the recipe.
- Every call says how to tell it worked and what to do when it is refused or its result is unknown.
- A step outside the API (a redirect, a webhook that arrives, an owner's action in the dashboard) is an `action` step, so the order is complete.
- Mark a call `"mock": false` when the mock server cannot show it: a call that sends values of its own, a step that depends on what an earlier call changed, or the provider doing something on its own. For most create and update calls that is the case.
- List in `rules` the ids of the business rules of every operation the recipe calls, when `src/rules/` exists. Do not copy their text.
- Do not say where the app's files go or in what order to build the app.

## Code

Code goes in `src/guide/code/<language>/`, one folder per plugin language (`typescript`, `python`, `dotnet`, `java`), in three folders:

| Folder | Holds | Rule |
|---|---|---|
| `templates/` | Modules an agent copies into the app: the client, webhook handling, storage, web components | Framework-free where it can be; a framework's part in its own small file |
| `scripts/` | Scripts the agent runs itself: `inspect` (read-only lookups, `whoami` first), `setup`, `seed`, `status`, `usage`, scheduled jobs | Print usage with no arguments. Take credentials from the environment. Exit non-zero and print the provider's code and request id on failure. Never print a secret |
| `tests/` | Tests and their fixtures (under `tests/fixtures/`) | Run with no credentials |

Rules for every code file:

- **Its first lines hold `purpose:`** in a comment, one line saying what the file is for. `assemble` lists the file in the guide skill with that line.
- **Every call to the API goes through the SDK.** No raw HTTP call, and no hand-written request, response or webhook type where the SDK exports one. Look the operation up in the SDK map first.
- **It does not restate an SDK skill.** Client construction, retries, error handling and the testing seams are described there; the code uses them.
- **It holds no secret, no account id and no personal data.** Fixtures have them replaced.
- **It does not work around a fault of the SDK or the definition.** Fix the definition and regenerate the SDK (*When the definition is wrong* in `SKILL.md`), then write the code against the corrected SDK.

### Checking the code

1. **Type-check** all files of a language together, with the strictest settings of its compiler or type checker, in a clean project that holds only the SDK (the one the plugin bundles under `sdk/`, or the published package its getting-started skill names) and the packages the records name.
2. **Run the tests.**
3. **Run each recipe in the sandbox**, when a credential exists, with the scripts and templates as written. Record what it showed as `live` sources.

A file that fails a check is fixed or removed before `assemble`.

### The code against the records

Type-checks and tests show that the code runs. They do not show that it does what the guide says: a template can fall back to a default the records forbid, or skip a case a record names. So the code is compared with the records, by an agent that wrote neither (a fresh subagent; you yourself only when you cannot start one, and then say so in the report).

For each language with code, the reviewer takes every record of the items the code should apply (stages 3, 6 and 7, and item 11.1), reads the code, and writes one line per record to `guide-work/code-review.jsonl`:

```json
{"record": "3.2.1", "language": "typescript", "verdict": "applied", "where": "templates/client.ts", "line": 4, "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
{"record": "3.1.1", "language": "typescript", "verdict": "no_code", "note": "who creates the key and where; nothing for code to apply", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
{"record": "7.7.6", "language": "typescript", "verdict": "contradicted", "where": "templates/webhook.ts", "note": "one-time items are skipped when the event has a subscription id", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
```

- `applied`: the file named in `where` does what the record says. Give the line when one line shows it.
- `no_code`: nothing in the code has to apply it, and `note` says why. A record the code should apply and does not is `contradicted`, not `no_code`.
- `contradicted`: the code does something else, or leaves out what the record requires. Fix the code, or the record if the code is right and a source supports it, and write a new line.

The reviewer also follows each recipe through the code beyond its last step: what happens when the result is taken back, when two kinds of item come together, when an event arrives that the SDK cannot read. A case the records do not cover is a missing record, and goes back to Step 5.

`guide.mjs codecheck` stamps each new line with a fingerprint of the record and the file, and lists what is still needed. A line is stale once its record or its file changes, and the comparison is made again. `check --final` refuses the guide while a record is not compared, is stale or is contradicted.

### Tests against the mock server

The APIMatic CLI serves a mock of the API from stub files, so a recipe test needs no credential.

- `apimatic mock generate` writes one stub per operation into `stubs/` at the project root, from the examples in the definition. It needs the signed-in CLI.
- `apimatic mock serve` serves them on port 4010 and prints `MOCKSERVER_URL=<origin>`. A request no stub describes is answered 418 with the difference from the closest stub, so a failing test explains itself. `apimatic mock serve --help` has the options.
- Point every server group of the client at that origin, the token endpoint included, and use the fixed test credentials of the stubs.
- A stub answers exactly the request of the definition's example, body included, and keeps no state. Reads without free values are answered. A create or update that sends other values than the example gets 418, so such a step is `"mock": false`, and its test uses a faked transport, as the testing skill of the language teaches, or the sandbox.
- The mock does not send webhooks. Test a handler with fixtures.

The stubs and the mock are the author's tools. They are not copied into the plugin.

Each recipe has one test file per language: the success path, and one test for each failure its steps name, against the mock server where it can show the step and with a faked transport where it cannot. Fixtures say where they came from in a comment or a sibling `README`: an example the provider publishes, or a real sandbox delivery with personal data replaced.
