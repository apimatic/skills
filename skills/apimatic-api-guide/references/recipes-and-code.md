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
- List in `rules` the ids of the business rules of every operation the recipe calls, when `src/rules/` exists, and in `records` the ids of the guide's records whose `scope` names one of those operations. Do not copy their text.
- A step the goal depends on is not optional. When it needs something the user may not have, such as a public address for a webhook, the recipe asks for that input before anything is created at the provider, and says how to get it. Code may be written first, with a clearly marked placeholder. It does not offer to leave the step out: an agent takes the offer, and the app misses its goal. When the user says it cannot be had, the recipe says what the user then gets instead, and the user agrees to that before the agent goes on.
- A rule that gives a wrong result without an error when it is ignored (a number shown without its unit, a list cut short, a filter that leaves things out) is not left in a record alone. When the recipe's flow meets it, say it in a few words in the `does` or the `check` of the step it belongs to, apply it in the template, and test it with a value that shows the fault. An agent that builds from the recipe may never open the record.
- List in `permissions` what the recipe's calls need and also what its scripts and background jobs read.
- Do not say where the app's files go or in what order to build the app.

## Code

Code goes in `src/guide/code/<language>/`, one folder per plugin language (`typescript`, `python`, `dotnet`, `java`), in three folders:

| Folder | Holds | Rule |
|---|---|---|
| `templates/` | Modules an agent copies into the app: the client, webhook handling, storage, web components | Framework-free where it can be; a framework's part in its own small file |
| `scripts/` | Scripts the agent runs itself: `inspect` (read-only lookups, `whoami` first), `setup`, `seed`, `status`, `usage`, scheduled jobs | Print usage with no arguments. Take credentials from the environment. Exit non-zero and print the provider's code and request id on failure. Never print a secret |
| `tests/` | Tests and their fixtures (under `tests/fixtures/`) | Run with no credentials |

Before you write a file, read the business rules of every operation it calls (`src/rules/`, when it exists) and the guide's records whose `scope` names one of them. Such a rule can change what a call returns without any error: a list that leaves out fields unless it is asked for them looks right in every test that reads only the names.

Rules for every code file:

- **Its first lines hold `purpose:`** in a comment, one line saying what the file is for. `assemble` lists the file in the guide skill with that line.
- **Every call to the API goes through the SDK.** No raw HTTP call, and no hand-written request, response or webhook type where the SDK exports one. Look the operation up in the SDK map first.
- **It does not restate an SDK skill.** Client construction, retries, error handling and the testing seams are described there; the code uses them.
- **It holds no secret, no account id and no personal data.** Fixtures have them replaced.
- **It does not work around a fault of the SDK or the definition.** Fix the definition and regenerate the SDK (*When the definition is wrong* in `SKILL.md`), then write the code against the corrected SDK.

### Checking the code

1. **Type-check** all files of a language together, with the strictest settings of its compiler or type checker, in a clean project that holds only the SDK (the one the plugin bundles under `sdk/`, or the published package its getting-started skill names) and the packages the records name.
2. **Run the tests.**
3. **Run each recipe in the sandbox**, when a credential exists, with the scripts and templates as written. Record what it showed as `live` sources. Where the app keeps or shows objects from a list, read a few of them alone too and compare every field the app uses: when the list lacks a value, ask the list for it, or read the object alone when the list cannot give it.
4. **Test the hard cases below** that can happen in this code, before the review and not after it. Take each fix out once: a test must fail.

| Case | What must hold |
|---|---|
| The user disconnects, cancels or signs out while a call is running | The late answer writes nothing back: no token, no access |
| Two users act on the same object at the provider, or connect the same account | Neither sees or changes what is only the other's |
| One item of a list or a batch cannot be read | The others are kept, and the bad one is reported |
| The first items of a queue fail every time | The later ones still get their turn |
| The same event or request arrives twice, or an older one arrives last | The result is the same as with one, and the newest state stays |
| The process stops between a call and saving its result | The next start neither repeats the effect nor loses it |
| The answer to a paid call is lost, and its result appears at the provider a little later | The app uses that result and pays once |
| A paid result cannot be saved, and the user tries again | No further paid call is made until saving works, and what was paid for is used |
| A later part of a long save fails, or the page is reloaded during it | A new try adds only the missing parts, or starts again after an undo |
| One part of a long job is refused for too many requests | The job waits and goes on, and no finished part is made again |
| A long text with wrapped lines, abbreviations and emoji is sent in parts | The parts together are the whole text, and none ends inside a character, or inside a sentence that fits in one part |
| A user changes the text or an option after a file was made from it, or reloads while parts are missing | The old file keeps the text and options it was made from, and the page says what is missing |
| A user changes one field twice, and the first call is retried | The second choice stays |
| Many changes arrive at once while a user saves | The save does not wait for them |
| A refresh fails, or the page was disconnected | What was shown stays, and the page then loads the current state |
| Somebody loses access to the app with a page open | The app refuses the next request, update and file; a link of the provider already handed out ends when it expires, and the guide says when |
| The owner archives or replaces, at the provider, an object the app finds by a key (a price), or the provider removes a choice the app offers (a model) | It is no longer offered, everything else goes on, and the owner is told which one is missing |
| An object is deleted at the provider, and no event arrives | An open list drops it within the time the guide states |
| An object has many closed parts | It opens without reading them, and each is read when it is opened |
| A stranger sends a webhook setup key while setup is closed | It is refused, and real events still pass |
| A first payment takes days, or fails later | Nothing opens before it arrived, and the user can start again, also with another choice |

A file that fails a check is fixed or removed before `assemble`.

### The code against the records

Type-checks and tests show that the code runs. They do not show that it does what the guide says, and a test can assert the fault. So the code, tests included, is compared with the records by an agent that wrote neither (a fresh subagent; you yourself only when you cannot start one, and then say so in the report). Give the reviewer the records, the recipes, the code and this section. Do not tell it what you expect it to find, and do not let it open `guide-work/code-review.jsonl`, which holds what earlier reviewers found: it writes its lines to a file of its own, and you append them.

For each language with code, the reviewer writes lines to `guide-work/code-review.jsonl`: one for every record the code should apply (the records of stages 3, 6 and 7 and of items 11.2 and 12.6, and any record whose `scope` names an operation a recipe calls), and one for every step of every recipe that has code. `guide.mjs codecheck` lists them. The examples are from this skill's example project:

```json
{"record": "6.5.1", "language": "typescript", "verdict": "applied", "where": "templates/subscriptions.ts", "listed": "5d1c0a7e", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
{"record": "6.1.1", "language": "typescript", "verdict": "no_code", "note": "no code file handles an amount", "listed": "5d1c0a7e", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
{"record": "7.2.1", "language": "typescript", "verdict": "contradicted", "where": "templates/subscriptions.ts", "note": "the signature is computed over the parsed body, and the record says the raw body", "listed": "5d1c0a7e", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
{"recipe": "01-start-a-subscription", "step": 4, "language": "typescript", "verdict": "applied", "where": "templates/subscriptions.ts", "listed": "5d1c0a7e", "reviewer": "a subagent that wrote neither", "date": "2026-12-24"}
```

- `applied`: the file named in `where` does everything the record or the step says. A `note` may say how.
- `no_code`: no code file has to apply it, and `note` says why: the record is about something a person or the provider does, about a feature no code file claims to have, about a route or page that the app and not these files provides, or it is a plain fact about an operation that asks nothing of the code. How a value has to be shown does ask something: a template that supplies a value for display, without what is needed to show it, is `contradicted`. One that only stores or passes data on is not. A value the code passes on for the provider to refuse is `no_code` when the provider refuses it with an error the code handles, and `contradicted` when it would fail later without one. A recipe step is `no_code` only when a person does it outside the app.
- `contradicted`: the code does something else, does only part of it, or leaves out what a recipe step promises. An input the guide tells the agent to ask the user for (item 11.2) is `contradicted` when no recipe step, script or template has a place for the answer. Fix the code, or the record if the code is right and a source supports it, and write a new line.

The reviewer also follows each recipe through the code past its last step: what the code does when the result is later undone, when the input holds more than the recipe's plain case, and when something arrives that it cannot read. A case no record covers is a missing record, and goes back to Step 5.

Run `guide.mjs codecheck` before each round. It lists what is needed, prints the id of this listing, and keeps in `guide-work/code-review-listed.json` what the records and files said at that moment. Give the id to the reviewer: every line it writes carries `"listed": "<the id>"`. Run after the round, `codecheck` stamps each new line with a fingerprint, but only when what the line compared still says what it said at that listing. A line about a file you changed after the listing is not counted and is needed again, whenever you add it. A line that names a file is stale once the record, the step or that file changes. A `no_code` line names no file, so it is stale once a code file is added or removed; in the last round the reviewer reads every `no_code` line again against the code as it then is. `check --final` refuses the guide while a record or a step is not compared, is stale or is contradicted.

A fix can bring a new fault, so the comparison takes several rounds: after each round of fixes the reviewer compares the changed files again and looks for what the fixes broke. It reports every fault it sees, also one that belongs to no record. The rounds end when one brings no contradiction and no new fault. The sandbox run of Step 7 was of the code before the fixes. After the last fix, run every recipe whose code changed in the sandbox again, with the cases the reviewer named.

### Tests against the mock server

The APIMatic CLI serves a mock of the API from stub files, so a recipe test needs no credential.

- `apimatic mock generate` writes one stub per operation into `stubs/` at the project root, from the examples in the definition. It needs the signed-in CLI.
- `apimatic mock serve` serves them on port 4010 and prints `MOCKSERVER_URL=<origin>`. A request no stub describes is answered 418 with the difference from the closest stub, so a failing test explains itself. `apimatic mock serve --help` has the options.
- Point every server group of the client at that origin, the token endpoint included, and use the fixed test credentials of the stubs.
- Note in `guide-work/plan.md` which steps of each recipe the mock server can show. It is the author's tool and is not in the plugin, so this is not a record.
- A stub answers exactly the request of the definition's example, body included, and keeps no state. Reads without free values are answered. A create or update that sends other values than the example gets 418, so such a step is `"mock": false`, and its test uses a faked transport, as the testing skill of the language teaches, or the sandbox.
- The mock does not send webhooks. Test a handler with fixtures.

The stubs and the mock are the author's tools. They are not copied into the plugin.

Each recipe has one test file per language: the success path, and one test for each failure its steps name, against the mock server where it can show the step and with a faked transport where it cannot. Fixtures say where they came from in a comment or a sibling `README`: an example the provider publishes, or a real sandbox delivery with personal data replaced.
