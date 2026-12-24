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

- Node.js 24 or later
- An APIMatic project: a directory that contains `src/`, with the API definition in `src/spec/` and the docs, if any, in `src/content/`
- The APIMatic CLI 2.8.0 or later, signed in (`apimatic auth login`). `apimatic mock --help` must work: the recipe tests use the mock server
- The generated plugin of this project, by default in `plugin/`. If there is none, generate it first (`apimatic plugin generate`, in the `apimatic-portal` skill): the code is checked against the SDK it bundles
- The business rules first (`apimatic-business-rules`), unless the user declines. A rule the API enforces belongs there, also when it spans several operations. Without them a recipe misses what its calls refuse, and the report says the guide is incomplete
- Optional: a sandbox credential in an environment variable, and a person who can answer for the provider. Without them the guide holds only what sources state, and the report says so

`<skill-dir>` below is the directory holding this `SKILL.md`. Run every command from the project root (the directory that *contains* `src/`).

## What goes where

```
src/
  spec/, content/            read: the API definition and the docs
  guide/                     written by `guide.mjs write`, never by hand; all of it is published in the plugin
    index.md                 the items that have records: variant, file, evidence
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
  spec-fixes.md              faults of the definition and the changes made for them
  code-review.jsonl          one line per record or recipe step, and language: where the code applies it
  contradictions.jsonl       each read of the guide against itself, and the pairs it found
  blind-tests.jsonl          one line per blind run; transcripts in blind-tests/
  changes/, questions.md     files of changes to records; what to ask the provider
plugin/                      the generated plugin; `guide.mjs assemble` adds api-guide/ and the guide skills
stubs/                       mock server stubs, for your tests only
```

Keep `guide-work/`: the records are the source of `src/guide/`, and the next run builds on them.

## Red Flags — STOP and re-read the relevant section

- About to write a fact from what you know about this API or one like it → every record names a source (`references/sources.md`). If no source states it, it is a question for the provider, or a practice of this guide marked as a `pattern`
- About to use a forum, a blog, another company's page, or a host's private instructions → only the definition, the SDK, the docs, the provider's own public sites, the sandbox and the provider's answers
- About to record what one operation enforces, or to repeat an SDK skill or the SDK map → that is a business rule or already in the plugin; leave it there, unless only the provider's site states the rule (`references/sources.md`)
- About to compare this API with another provider's → do not
- About to call production, write in the sandbox without saying what you create, or ask for a key's value → sandbox only, read first, credentials by variable name only
- About to put a key, a token, an account id or personal data in a record, an evidence file or a code file → replace it; everything in `src/guide/` is published
- About to write a raw HTTP call or your own request or response type in a code file → every call goes through the SDK and its models
- About to collect facts or write code on an SDK you have not tested against real responses and events → Step 3 first
- About to note a fault of the definition and move on, or to write code around it → fix the definition and regenerate the SDK (`references/sdk-check.md`)
- About to call the code finished because it type-checks and its tests pass → compare it with the records (Step 10)
- About to say where the app's files go or in which order to build it → the guide gives facts, recipes and code; the project decides its structure
- About to edit a `.md` file in `src/guide/`, or to give or change an id → change the records, then run `guide.mjs write`
- About to leave an item out, or to publish a line that says something is absent or was not produced → answer every item in `applies.jsonl` (yes, no with the reason, unknown with the question); the plugin lists only what it holds
- About to judge the guide by reading it yourself, or to tell a reviewer or a blind agent what to expect → a blind run uses a fresh agent that has only the plugin (`references/blind-tests.md`), and a reviewer gets the material and the task only
- About to finish while `guide.mjs check --final` reports an error, or a code file does not type-check → fix it first

## Communication Guidelines

- Tell the user what you are doing in plain words ("Reading the definition"). Do not show script output or records unless they ask.
- Ask the questions of Step 1 together, and those for the provider together. Otherwise ask nothing until the report.
- Never repeat a credential, and never ask for one in the chat.

## Workflow

### Step 1: Look at the project and agree the scope

1. Find the project root and the generated plugin. The plugin's languages are the folders under `plugin/skills/` (`typescript`, `python`, `dotnet`, `java`). Read the names you will need from the plugin itself: the SDK's package and client, and the `<api>` in its skill names. They may differ from the plugin's display name.
2. If `guide-work/records/` exists, this is a re-run: go to *Running it again*.
3. If `src/guide/` holds files and `guide-work/` does not exist, someone wrote a guide another way: `write` would replace it. Ask the user before going on.
4. Ask the user once, in one message:
   - which plugin languages get code (default: all of them);
   - which hosts get adapters (default: the list in `references/adapters.md`);
   - whether a sandbox credential is available, and the name of the environment variable that holds it;
   - who answers questions for the provider;
   - the goals their users most want, if they already know.
5. If a sandbox variable was named, check that your shell can see it, without printing it: `node -e "process.exit(process.env.<NAME> ? 0 : 1)"`. If it cannot, follow *live* in `references/sources.md`: a session that is already running does not see a variable set in another window. Never accept the value in the chat.
6. Write the answers to `guide-work/plan.md`.

### Step 2: Read what the definition states

Run `node <skill-dir>/scripts/guide.mjs facts` and read `guide-work/spec-facts.md` whole. If it reports a YAML file it cannot read, tell the user, and with their agreement convert that file to OpenAPI JSON (`apimatic api transform --format oas3 --file <the file> --destination <a folder>`) and put the JSON in `src/spec/` in its place.

### Step 3: Check the SDK before you rely on it

Follow `references/sdk-check.md`. Pass every webhook example of the definition through the SDK's event parser, and check that the SDK can select each environment. With a sandbox credential, call every read operation once through the SDK and pass the account's past events through its parser. Each answer or event the SDK cannot read is a fault of the definition: fix it as that file says, and regenerate, before you collect a single fact.

### Step 4: Answer every item

Run `node <skill-dir>/scripts/guide.mjs items`. For each item, read its card and answer in `guide-work/applies.jsonl` (`references/records.md`):

| Items | Card file |
|---|---|
| 1.4, 2.1 to 2.3, 3.1 to 3.6 | `references/items-choose-access.md` |
| 5.1 to 5.5, 6.1 to 6.7 | `references/items-calls-responses.md` |
| 7.1 to 7.9 | `references/items-flows.md` |
| 8.1 to 8.4, 9.1 to 9.3, 10.1 to 10.7 | `references/items-test-operate.md` |
| 11.2 to 11.7, 12.6 | `references/items-working.md` |

Decide from the facts and the docs. Where they do not settle it, answer `unknown` with the question, and add the question to `guide-work/questions.md`. Some lines of a card can only be finished later: the permissions of each recipe in Step 6, the variables the code reads in Step 7.

### Step 5: Collect the facts

Each card file is one group. A group reads its card file, `references/records.md` and `references/sources.md`, then writes a record for every fact of every item that applies, to `guide-work/records/<group>.jsonl`.

- **If you can start subagents,** give each group to its own subagent, up to four at a time. Tell it the project root, the plugin directory, the full paths of the three reference files and of `guide.mjs`, the items that apply, the sandbox variable's name if there is one, and a folder of its own for scripts (`guide-work/scratch/<group>/`).
- **Otherwise** do the groups yourself, one after another.

Then put `guide-work/questions.md` to the person who answers for the provider, once, and turn each answer into an `authored` record or a changed answer in `applies.jsonl`.

### Step 6: Write the recipes

Follow `references/recipes-and-code.md`: take the flows the project and the provider's site already describe, generate the rest from the goals the user keeps, and prove each one in the sandbox or with the provider. One file per goal in `guide-work/recipes/`, and one item 7.9 record per goal that names it.

### Step 7: Write and check the code

For each language in the plan, write `src/guide/code/<language>/` as `references/recipes-and-code.md` says: the templates each recipe needs, the scripts (`inspect` first), and one test file per recipe. Type-check all of it against the SDK, run the tests, and run each recipe in the sandbox when there is a credential. Name each recipe's files in its `code`.

### Step 8: Write the adapters

Follow `references/adapters.md`: for each host in the plan, read its public docs and write a record with `scope` `["host:<name>"]` wherever the host changes an answer.

### Step 9: Check the quotes, write, and check again

1. Run `node <skill-dir>/scripts/guide.mjs quotes`. Fix every error: copy the quote again, exactly, from its file or snapshot, or remove the record if the source does not state it.
2. Run `node <skill-dir>/scripts/guide.mjs write`. It gives every new record its id and writes `src/guide/`. Read its size warnings: a part over its limit is split for you, by item and then inside an item; a recipe or an adapter over its limit you shorten.
3. The second pass: run `guide.mjs sample`, check each sampled record against its sources as `references/sources.md` says (a subagent that wrote none of the records, if you can start one), write the verdicts to `guide-work/review.jsonl`, run `guide.mjs review`, then `quotes` and `write` again.
4. Read the guide against itself, as *The guide against itself* in `references/sources.md` says: one reader goes through every published part, the recipes and the business rules of the recipes' operations, and lists in `guide-work/contradictions.jsonl` each pair of statements that cannot both be followed. Resolve each pair in the records, then run `guide.mjs contradictions`.
5. Run `node <skill-dir>/scripts/guide.mjs check --plugin plugin` and fix every error until it prints `OK`. Use `--draft`, on `check` and on `assemble`, only while questions to the provider are still open: the steps below can go on meanwhile, and `check --final` refuses an open question.

### Step 10: Compare the code with the records

Code that type-checks and passes its tests can still do something else than the guide says. Follow *The code against the records* in `references/recipes-and-code.md`: an agent that wrote neither the records nor the code goes through every record the code should apply and every step of every recipe, for each language, and writes to `guide-work/code-review.jsonl` where the code applies it, that no code has to, or that the code contradicts it. Tests are code too: a test can assert the fault. Fix every contradiction in the code or in the record, and have the changed files compared again, until `node <skill-dir>/scripts/guide.mjs codecheck` prints `OK`. Expect two or three rounds, because a fix can bring a new fault. After the last fix, run every recipe whose code changed in the sandbox again.

### Step 11: Add the guide to the plugin

Run `node <skill-dir>/scripts/guide.mjs assemble --plugin plugin`. It copies `src/guide/` (without `code/`) to `plugin/api-guide/`, writes `plugin/skills/<language>/<language>-<api>-guide/` with the code and a `SKILL.md` built from the records, and adds an "API guide" row to the plugin's index skill.

`apimatic plugin generate --force` replaces the plugin folder and does not copy `src/guide/`, so run `assemble` again after every generation.

### Step 12: Blind runs

Follow `references/blind-tests.md`. Run `node <skill-dir>/scripts/guide.mjs blind` to see what is needed, then:

1. For every recipe, in every language that has code, give a fresh agent that has only the installed plugin the recipe's goal in a user's words. Save the transcript, judge the seven criteria, and add the run to `guide-work/blind-tests.jsonl`.
2. Ask a fresh agent questions of fact about records in at least five parts of the guide, and add each one.
3. Trace every failure to the record, recipe or code that misled the agent, fix it there, run Steps 9 to 11 again, and make the run again with a new agent. Read each passing transcript too, for what the agent looked for and did not find, and add it.
4. Run `node <skill-dir>/scripts/guide.mjs check --final --plugin plugin` until it prints `OK`. It refuses the guide while a question to the provider is open, a record or a recipe step is not compared with the code, the guide changed after it was last read against itself, or a recipe lacks a passing run on the recipe as it is now.

### Step 13: Report

Tell the user, briefly:

- how many items apply, which do not and why (not in the plugin), and which are unknown; how many records, recipes and adapters; which languages have code;
- the evidence: how many records of each kind, and which recipes ran in the sandbox;
- the SDK check: how many read operations and past events the SDK could read, and which operations could not be called;
- the second pass: how many records were checked, confirmed, corrected and rejected;
- the code review: how many records the code applies, how many need no code, and what was contradicted and fixed; the contradictions found between records, and any left open;
- the blind runs: how many were made per recipe, what failed first and what was changed, and which questions of fact passed;
- what was not tested: without a sandbox credential nothing was observed; web pages were read on the dates given;
- conflicts between sources, fixes made to the definition and faults left (`guide-work/spec-fixes.md`), rules kept as records because only the provider's site states them, and sandbox objects left behind;
- the open questions for the provider, all together;
- next: publish the plugin (the `apimatic-portal` skill); keep `guide-work/` for the next run.

## When the definition is wrong

Any step can show that the definition disagrees with the API. The SDK is wrong in the same place, so no fact or code in the guide can make it work. Follow *When the definition is wrong* in `references/sdk-check.md`: log the fault in `guide-work/spec-fixes.md`, fix `src/spec/` with the user's agreement, regenerate the plugin, and run the failed check again.

## Running it again

When the definition, the docs, the provider's site, the SDK or this skill change, or the user asks to update the guide, do Step 1 first (it sends you here), then follow `references/running-again.md`: the order of the steps, how several agents change existing records through files of changes (`guide.mjs change`), and what to do with the working files of the earlier run.

## References

- `references/items-choose-access.md`, `references/items-calls-responses.md`, `references/items-flows.md`, `references/items-test-operate.md`, `references/items-working.md`: the item cards
- `references/records.md`: the answer per item, the record, the recipe file, what `write` makes, and the size limits
- `references/running-again.md`: updating a guide that exists, files of changes, the working files of earlier runs
- `references/sdk-check.md`: testing the SDK against examples and real responses, and fixing the definition when it is wrong
- `references/sources.md`: where facts may come from, the sandbox rules, conflicts, and the second pass
- `references/recipes-and-code.md`: finding or generating recipes, the code folders, checking code, what the mock server can and cannot show, and comparing the code with the records
- `references/adapters.md`: the hosts, what an adapter states, and where its facts come from
- `references/blind-tests.md`: what a blind run is, the criteria, questions of fact, and what to do when a run fails
- `scripts/guide.mjs`: `items`, `facts`, `quotes`, `change`, `write`, `sample`, `review`, `check`, `codecheck`, `contradictions`, `assemble` and `blind`
