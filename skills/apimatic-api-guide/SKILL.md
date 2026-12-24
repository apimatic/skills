---
name: apimatic-api-guide
description: Use when a user wants a deep Context Plugin for their API, a plugin that also tells an agent how the API behaves beyond its contracts and its business rules, and what to build with it. Covers credentials and environments, paging, errors and limits, repeatable writes, webhooks, recipes, test data, going live and operating, each fact with its source, plus templates, scripts and tests per language and adapters per hosting platform. Writes records to guide-work/, generates src/guide/ from them, and adds it to the generated plugin as api-guide/ with one guide skill per language. Also use to update or check that guide after the API definition, the docs or the SDK changed, or when the user asks how to add an API guide, recipes or host adapters to a Context Plugin.
---

# APIMatic API Guide

Write the API guide of an APIMatic project and add it to its Context Plugin. The guide is what an agent needs to know about an API that neither its definition nor its business rules give: how to get access, how the API behaves as a whole, which calls reach a goal, how to test, go live and operate. Every fact is a record that names its source, and the published files are generated from the records.

The plugin APIMatic generates (the base plugin) carries the SDK, its skills and, when the project has them, `business-rules/`. This skill adds two things to it: `api-guide/`, language-neutral facts and recipes, and one `<language>-<api>-guide` skill per language with templates, scripts and tests. The skill body IS the instructions: do every step yourself; ask the user only where a step says to.

## When to Use

- The user wants a deep Context Plugin, or wants recipes, an API guide or host adapters in their plugin
- The API definition, the docs, the provider's site or the SDK changed and the guide needs to follow
- The user asks to check or fix `src/guide/`

**When NOT to use:** rules about one operation (the `apimatic-business-rules` skill); generating the SDK, the portal or the base plugin (the `apimatic-sdk` and `apimatic-portal` skills); changing the API definition or the docs.

## Prerequisites

- Node.js 24 or later (for `scripts/guide.mjs`; it has no dependencies)
- An APIMatic project: a directory that contains `src/`, with the API definition in `src/spec/` and the docs, if any, in `src/content/`
- The APIMatic CLI v2, signed in (`apimatic auth login`)
- The generated plugin of this project, by default in `plugin/`. If there is none, generate it first (`apimatic plugin generate`, in the `apimatic-portal` skill): the code is checked against the SDK it bundles
- Recommended first: the business rules (`apimatic-business-rules`), so recipes can name the rules of their operations
- Optional: a sandbox credential in an environment variable, and a person who can answer for the provider. Without them the guide holds only what sources state, and the report says so

`<skill-dir>` below is the directory holding this `SKILL.md`. Run every command from the project root (the directory that *contains* `src/`).

## What goes where

```
src/
  spec/, content/            read: the API definition and the docs
  guide/                     written by `guide.mjs write`, never by hand; all of it is published in the plugin
    index.md                 every item: whether it applies, its variant, its file, its records
    <part>.md                decide, domain, access, calls, responses, reliability, events, frontend, data,
                             testing, go-live, operate, working-rules: only the parts that have records
    recipes/<nn>-<goal>.md   one per user goal
    adapters/<host>.md       one per framework or hosting platform
    code/<language>/         written by you: templates/, scripts/, tests/
guide-work/                  your working files: outside src/, never uploaded or published
  plan.md                    the scope agreed in Step 1
  spec-facts.md              what the definition states, from `guide.mjs facts`
  applies.jsonl              one answer per item: yes, no with the reason, or unknown with the question
  records/<name>.jsonl       one record per fact, with its sources
  recipes/<nn>-<goal>.json   one recipe per goal
  web/, live/                saved pages and sandbox evidence the records point to
  blind-tests.jsonl          one line per blind run; transcripts in blind-tests/
  questions.md               what to ask the provider
plugin/                      the generated plugin; `guide.mjs assemble` adds api-guide/ and the guide skills
stubs/                       mock server stubs, for your tests only
```

The records are the source of `src/guide/`; the next run builds on them. Keep `guide-work/`.

## Red Flags — STOP and re-read the relevant section

- About to write a fact from what you know about this API or one like it → every record names a source (`references/sources.md`). If no source states it, it is a question for the provider
- About to use a forum, a blog, another company's page, or a host's private instructions → only the definition, the SDK, the docs, the provider's own public sites, the sandbox and the provider's answers
- About to record what one operation enforces, or to repeat an SDK skill or the SDK map → that is a business rule or already in the plugin; leave it there
- About to compare this API with another provider's → do not
- About to call production, write in the sandbox without saying what you create, or ask for a key's value → sandbox only, read first, credentials by variable name only
- About to put a key, a token, an account id or personal data in a record, an evidence file or a code file → replace it; everything in `src/guide/` is published
- About to write a raw HTTP call or your own request or response type in a code file → every call goes through the SDK and its models
- About to note a fault of the definition and move on, or to write code around it → fix the definition and regenerate the SDK (*When the definition is wrong*)
- About to say where the app's files go or in which order to build it → the guide gives facts, recipes and code; the project decides its structure
- About to edit a `.md` file in `src/guide/`, or to give or change an id → change the records, then run `guide.mjs write`
- About to leave an item out → answer every item in `applies.jsonl`: yes, no with the reason, or unknown with the question
- About to judge the guide by reading it yourself, or to brief the agent that tests it → a blind run uses a fresh agent that has only the plugin (`references/blind-tests.md`)
- About to finish while `guide.mjs check --final` reports an error, or a code file does not type-check → fix it first

## Communication Guidelines

- Tell the user what you are doing in plain words ("Reading the definition", "Running the subscription recipe in the sandbox"). Do not show script output or records unless they ask.
- Ask the questions of Step 1 together, and the questions for the provider together. Otherwise ask nothing until the report.
- Never repeat a credential, and never ask for one in the chat.

## Workflow

### Step 1: Look at the project and agree the scope

1. Find the project root and the generated plugin. The plugin's languages are the folders under `plugin/skills/` (`typescript`, `python`, `dotnet`, `java`). With no plugin, generate it first.
2. If `guide-work/records/` exists, this is a re-run: go to *Running it again*.
3. If `src/guide/` holds files and `guide-work/` does not exist, someone wrote a guide another way: `write` would replace it. Ask the user before going on.
4. Ask the user once, in one message:
   - which plugin languages get code (default: all of them);
   - which hosts get adapters (default: the list in `references/adapters.md`);
   - whether a sandbox credential is available, and the name of the environment variable that holds it;
   - who answers questions for the provider;
   - the goals their users most want, if they already know.
5. Write the answers to `guide-work/plan.md`.

### Step 2: Read what the definition states

Run `node <skill-dir>/scripts/guide.mjs facts` and read `guide-work/spec-facts.md` whole. If it reports a YAML file it cannot read, tell the user, and with their agreement convert that file to OpenAPI JSON (`apimatic api transform --format oas3 --file <the file> --destination <a folder>`) and put the JSON in `src/spec/` in its place.

### Step 3: Answer every item

Run `node <skill-dir>/scripts/guide.mjs items`. For each item, read its card and answer in `guide-work/applies.jsonl` (`references/records.md`):

| Items | Card file |
|---|---|
| 1.4, 2.1 to 2.3, 3.1 to 3.6 | `references/items-choose-access.md` |
| 5.1 to 5.5, 6.1 to 6.7 | `references/items-calls-responses.md` |
| 7.1 to 7.9 | `references/items-flows.md` |
| 8.1 to 8.4, 9.1 to 9.3, 10.1 to 10.7 | `references/items-test-operate.md` |
| 11.2 to 11.7, 12.6 | `references/items-working.md` |

Decide from the facts and the docs. Where they do not settle it, answer `unknown` with the question, and add the question to `guide-work/questions.md`.

### Step 4: Collect the facts

Each card file is one group. A group reads its card file, `references/records.md` and `references/sources.md`, then writes a record for every fact of every item that applies, to `guide-work/records/<group>.jsonl`.

- **If you can start subagents,** give each group to its own subagent, up to four at a time. Tell it the project root, the plugin directory, the full paths of the three reference files and of `guide.mjs`, the items that apply, and the sandbox variable's name if there is one.
- **Otherwise** do the groups yourself, one after another.

Then put `guide-work/questions.md` to the person who answers for the provider, once, and turn each answer into an `authored` record or a changed answer in `applies.jsonl`.

### Step 5: Write the recipes

Follow `references/recipes-and-code.md`: take the flows the project and the provider's site already describe, generate the rest from the goals the user keeps, and prove each one in the sandbox or with the provider. One file per goal in `guide-work/recipes/`, and one item 7.9 record per goal that names it.

### Step 6: Write and check the code

For each language in the plan, write `src/guide/code/<language>/` as `references/recipes-and-code.md` says: the templates each recipe needs, the scripts (`inspect` first), and one test file per recipe. Type-check all of it against the SDK, run the tests, and run each recipe in the sandbox when there is a credential. Name each recipe's files in its `code`.

### Step 7: Write the adapters

Follow `references/adapters.md`: for each host in the plan, read its public docs and write a record with `scope` `["host:<name>"]` wherever the host changes an answer.

### Step 8: Check the quotes, write, and check again

1. Run `node <skill-dir>/scripts/guide.mjs quotes`. Fix every error: copy the quote again, exactly, from its file or snapshot, or remove the record if the source does not state it.
2. Run `node <skill-dir>/scripts/guide.mjs write`. It gives every new record its id and writes `src/guide/`. Read its size warnings: a part over its limit is split by item for you; a recipe or an adapter over its limit you shorten.
3. The second pass: run `guide.mjs sample`, check each sampled record against its sources as `references/sources.md` says (a subagent that wrote none of the records, if you can start one), write the verdicts to `guide-work/review.jsonl`, run `guide.mjs review`, then `quotes` and `write` again.
4. Run `node <skill-dir>/scripts/guide.mjs check --plugin plugin` and fix every error until it prints `OK`. Use `--draft` only while questions to the provider are still open.

### Step 9: Add the guide to the plugin

Run `node <skill-dir>/scripts/guide.mjs assemble --plugin plugin`. It copies `src/guide/` (without `code/`) to `plugin/api-guide/`, writes `plugin/skills/<language>/<language>-<api>-guide/` with the code and a `SKILL.md` built from the records, and adds an "API guide" row to the plugin's index skill.

APIMatic does not copy `src/guide/` into the plugin by itself. `apimatic plugin generate --force` replaces the plugin folder, so run `assemble` again after every generation.

### Step 10: Blind runs

Follow `references/blind-tests.md`. Run `node <skill-dir>/scripts/guide.mjs blind` to see what is needed, then:

1. For every recipe, in every language that has code, give a fresh agent that has only the installed plugin the recipe's goal in a user's words. Save the transcript, judge the seven criteria, and add the run to `guide-work/blind-tests.jsonl`.
2. Ask a fresh agent questions of fact about records in at least five parts of the guide, and add each one.
3. Trace every failure to the record, recipe or code that misled the agent, fix it there, run Steps 8 and 9 again, and make the run again with a new agent.
4. Run `node <skill-dir>/scripts/guide.mjs check --final --plugin plugin` until it prints `OK`. It refuses the guide while any recipe lacks a passing run on the recipe as it is now.

### Step 11: Report

Tell the user, briefly:

- how many items apply, do not apply and are still unknown; how many records, recipes and adapters; which languages have code;
- the evidence: how many records are stated, observed, both and authored, and which recipes ran in the sandbox;
- the second pass: how many records were checked, confirmed, corrected and rejected;
- the blind runs: how many were made per recipe, what failed first and what was changed, and which questions of fact passed;
- what was not tested, in one line: without a sandbox credential nothing was observed, and web pages were read on the dates the records give;
- conflicts between sources, the fixes made to the definition and any fault left unfixed (`guide-work/spec-fixes.md`), and sandbox objects left behind;
- the open questions for the provider, all together;
- next: publish the plugin (`apimatic plugin publish`, in the `apimatic-portal` skill); keep `guide-work/` for the next run.

## When the definition is wrong

A sandbox call can contradict the definition: a field comes back null that it declares non-nullable, a status arrives that it does not declare, a parameter it marks optional is refused. The SDK is generated from the definition, so it is wrong in the same place, and no fact or code in the guide can make it work. The fault is fixed in the definition; an agent that uses the plugin never meets it.

1. Save the evidence under `guide-work/live/`, and add the fault to `guide-work/spec-fixes.md`: the place in the definition, what it says, what the sandbox showed, and the smallest change that makes them agree.
2. At the end of the step you are in, show the user the list once and ask whether to make the changes in `src/spec/`. Change only what a sandbox call or the provider's own docs show; never tidy the definition otherwise.
3. With a yes: make the changes, run `apimatic api validate`, then `apimatic plugin generate --force` so the plugin's SDK follows, and `guide.mjs facts`. Run `guide.mjs quotes` (a `spec` quote may have moved), type-check and test the code again, and run `assemble` again at Step 9. If the SDK is also published as a package, tell the user it must be published again; do not publish it yourself.
4. With a no: leave out the recipe step or the code the fault breaks, keep the entry in `spec-fixes.md` marked as declined, and name it in the report.

## Running it again

When the definition, the docs, the provider's site or the SDK change, or the user asks to update the guide, do Step 1 first (it sends you here), then:

1. Run `guide.mjs facts` and compare the new `spec-facts.md` with what the records say.
2. Fetch every `web` source again and replace its snapshot.
3. Run `guide.mjs quotes`. Each error names a record whose quote is gone. Read the source again and fix the record (its id stays), or remove it: replace its line with `{"id": "<its id>", "removed": "<why>"}`.
4. Revisit the answers in `applies.jsonl` that the changes touch, and add records and recipes for what is new, as in Steps 3 to 7.
5. Type-check and test the code again against the current SDK.
6. Then Steps 8 to 11. `guide.mjs blind` shows which blind runs the changes made stale. New records take the next free number; ids never change.

## References

- `references/items-choose-access.md`, `references/items-calls-responses.md`, `references/items-flows.md`, `references/items-test-operate.md`, `references/items-working.md`: the item cards
- `references/records.md`: the answer per item, the record, the recipe file, what `write` makes, and the size limits
- `references/sources.md`: where facts may come from, the sandbox rules, conflicts, and the second pass
- `references/recipes-and-code.md`: finding or generating recipes, the code folders, checking code, tests against the mock server
- `references/adapters.md`: the hosts, what an adapter states, and where its facts come from
- `references/blind-tests.md`: what a blind run is, the criteria, questions of fact, and what to do when a run fails
- `scripts/guide.mjs`: `items`, `facts`, `quotes`, `write`, `sample`, `review`, `check`, `assemble` and `blind`
