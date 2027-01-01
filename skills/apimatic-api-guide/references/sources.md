# Where facts may come from

A record counts only when a source states it or a sandbox call shows it. Use the sources in this order, and stop at the first that settles the fact; add a later one when it confirms or contradicts.

| Order | Kind | What it is | Rule |
|---|---|---|---|
| 1 | `spec` | The API definition in `src/spec/` | Start from `guide-work/spec-facts.md`, then quote the file itself |
| 2 | `sdk` | The generated SDK and its map, in the plugin | For what the SDK does: variable names, the retry settings, the paging helper, the verifier |
| 3 | `docs` | The project's docs in `src/content/` | Quote the page |
| 4 | `web` | The provider's own public sites: documentation, pricing, terms, status, changelog | Only the provider's own domains; for a host adapter, the host's own docs. Save the page text first, then quote the saved text |
| 5 | `live` | A call to the provider's sandbox | Only with a sandbox credential the user supplied in an environment variable. Read before you write |
| 6 | `authored` | An answer from someone who speaks for the provider | For what no source states. Ask once, with all questions together |
| 7 | `pattern` | A practice this guide recommends, which the provider does not state | Only for how to build safely on the facts, never for how the API behaves. Give the reason |

Do not use what you remember about this API or one like it, a forum, a blog, another company's site, or the user's application code. If you are unsure whether a source states something, it does not: write the question down for the provider.

## spec and sdk

- Run `guide.mjs facts` and read `guide-work/spec-facts.md` whole. It lists servers, security schemes and scopes, version markers, paging parameters, error statuses and schemas, limit headers, idempotency headers, media types, webhooks, areas and every operation.
- A fact line is a pointer. Open the definition there and copy the words that state the fact into the `quote`.
- Use an `sdk` source for a fact about the SDK, with the path of the file that shows it, relative to the plugin root: for example `sdk/typescript/src/servers.ts`, or the SDK map.

## docs

Read every page under `src/content/` once, and note per page which items it speaks to. A page about what the API enforces belongs to the business rules, also when the rule spans several operations: that skill's record takes a list of operations. A page that walks through several calls is a recipe (`recipes-and-code.md`).

## web

1. Find the pages from the definition and the docs first: `externalDocs`, links in descriptions, the site named in `info`. Then the provider's pricing, terms, status and changelog pages.
2. Fetch a page, and save its text as Markdown to `guide-work/web/<name>.md`, with its address and today's date on the first line. One file per page.
3. Quote from the saved file. `quotes` checks the quote against it, so the record can be checked later without the network.
4. On a re-run, fetch each page again and replace its snapshot. A quote that is no longer there means the page changed: read it and fix or remove the record.

Pricing and terms change. Give each such record's `read` date, and never round or convert a figure.

## live

A sandbox call can confirm a stated fact (`both`) or show one no source states (`observed`), such as a field that is null in practice or the format of an id.

- **"The sandbox"** in these files is the place where a call can do no harm. Many APIs have none by that name. Then it is an account, workspace or project made for testing, which holds nothing real and reaches no real person, and which its owner has agreed to use. It may run on the production host, but only when a call there moves no money, costs nothing and has no effect outside it: an empty live account that can charge a card or send a message is production. So is any account that holds real data, or whose owner has not agreed.
- Write `environment` as one of `sandbox` (a separate environment of the provider), `test mode` (one host, and the key selects test or live), `test workspace` (an account, workspace or project made for testing) or `production`. Older records may use other words; they stay valid.
- Use the sandbox only. A call to production needs the user's explicit yes for that call, and the record names them in `approved_by`.
- Take the credential from the environment variable the user named. Never ask for its value, print it, or write it to a file.
- Make calls through the SDK, with a script under `src/guide/code/<language>/scripts/` or a throw-away script in `guide-work/`.
- Read first. Before a write, say what it creates; name created objects with a prefix such as `guide-test-`; remove or archive them afterwards, by the ids noted when made, and list any that remain in the report. When the API cannot delete such an object, make one and use it again for later tests.
- Save the evidence to `guide-work/live/<name>.json`: the operation, the request without its credential, the status, and the response with personal data and tokens replaced by `"removed"`. `quotes` refuses a file that looks like it holds a secret.
- Stay well under the rate limit, and stop on a 429.

With no sandbox credential, write no `live` source. The report then says which facts were not observed.

**When your shell cannot see the variable.** A session that is already running does not see a variable set afterwards in another window. Ask the user to save it for their account and then either to start the session again from a new shell, or, where the system keeps saved variables readable, read it in the command that needs it without printing it (Windows PowerShell: `[Environment]::GetEnvironmentVariable('<NAME>', 'User')`). The commands that save it: `setx <NAME> "<value>"` on Windows, a line `export <NAME>=<value>` in the shell's profile elsewhere. The user runs them in their own terminal, never in the chat.

## authored

- Collect every `unknown` item and every fact no source settles in `guide-work/questions.md`, each with the item id and why it matters.
- Ask the user once who answers for the provider, and put the questions to that person together.
- An answer becomes a record with `evidence` `authored` and a source naming the author, the date, the question and, in `answer`, what the author said. The record states no more than the answer: an answer about one case is not widened to others.
- Do not answer on the provider's behalf. An unanswered question stays `unknown`, and the report lists it.

## pattern

Some lines of a card ask for a practice and not a fact of the provider: never seed when the app starts, name test objects with a prefix, what to tell a user after a refused payment, when to raise a go-live step. No provider page states these, and they are not the provider's answer either. Write them with `evidence` `pattern` and a source `{"kind": "pattern", "reason": "..."}` that says in one line why the guide recommends it. The published line is marked as a practice of the guide, so an agent can tell it from what the provider says.

A pattern never says how the API behaves. If the sentence would be false for another provider's API, it needs a real source. A practice that rests on a fact ("store the event before answering, because a delivery is retried for three days") cites that fact beside the pattern source: a record may carry `web`, `spec`, `sdk` or `live` sources with a `pattern` one, and its evidence stays `pattern`. A record that states a fact and a practice in one sentence is split into two.

## When sources disagree

Write one record with both sources and a `conflict` line naming them and which the record follows. A sandbox observation outweighs a statement; the page about the topic outweighs a general page; the newer dated page outweighs the older. Legal terms and a pricing page are not outranked by documentation, nor the other way round: when they disagree on what the user pays or owes, the record names both, follows neither, and the difference is a question for the provider.

A definition that disagrees with the sandbox is different: the SDK is built from it, so the code cannot work until it is fixed. Do not record the fault as a fact, and do not work around it. Fix the definition and regenerate, as *When the definition is wrong* in `SKILL.md` says.

## Rules only the provider's site states

The business rules are written from `src/spec/` and `src/content/` alone. A rule of one operation that only the provider's own site states (a page saved as a `web` source) would therefore be in neither place. Keep it in the guide, as a record with the operations in `scope` and the `web` source:

- When the rule is about a flow one of the items describes, it is a record of that item: 7.4 for a rule about the provider's UI, 7.7 for one about access, 6.7 for one about two changes at once.
- Any other rule of a single call is a record of item 13.1, which is not an item of the taxonomy but the place for these rules. It is published in `operation-rules.md` and is not repeated in a guide skill. Never use item 11.4 for it: every guide skill repeats that item.
- An error code for a condition the business rules already have is such a record too, of item 13.1, with the rule's id in `fields.rule` (a list when the code fits several) and the code in `fields.code`: the business rule cannot cite the page that names the code. The page of a single code is a source like any other page.
- Not a record: a bound the definition's schema already states (a maximum, a pattern), with or without a code.
- How far to go: write these records for the operations the recipes and the scripts call. For the other operations one record of item 6.3 that links the provider's error reference is enough; a full copy of that page is a large part of the guide and serves few agents.
- A refusal that only the sandbox shows, which neither the definition nor the site states, is a record of item 13.1 with a `live` source.

Name the record in `records` of every recipe that calls one of its operations, so an agent that follows the recipe meets it, and the code review compares the code with it.

Tell the user in the report how many such records there are. They belong in the project's docs: once the provider adds the page to `src/content/`, the business rules take the rule over and the record is removed.

## The second pass

`guide.mjs sample` puts a random 10% of each records file, and at least five records of it (all of a smaller file), into `guide-work/sample.jsonl`. For each record, open every source and decide:

- **confirmed:** the sources state the fact as written, and every field follows from them;
- **corrected:** the sources state it, but a field is wrong, or the fact is true and the record cites the wrong source. Give the right value of each field you change, whole;
- **rejected:** the sources do not state it, or it restates an SDK skill, or it is a rule about one operation that the project's definition or docs state (that one belongs to the business rules).

Add one line per record to `guide-work/review.jsonl`, then run `guide.mjs review`:

```json
{"id": "6.2.1", "verdict": "corrected", "reason": "The page says 100 at most, not 200.", "corrected": {"fields": {"default_page_size": 50, "max_page_size": 100}}}
```

Only a corrected or rejected line needs a `reason`. `review` applies a verdict only to a record of the current sample, as it was when sampled; to go through all of one file, run `guide.mjs sample <that records file>`, which takes it whole. When a run updates a guide, run `guide.mjs sample <record id>...` with the ids of the new and changed records: the sample then holds these and no others.

A correction counts as wrong content when it changes what the record states (`statement`, `fields`, `variant` or `scope`), and not when it only adds or replaces a source. If more than a quarter of one file's sample is rejected or wrong in content, go through all of that file's records the same way; `review` names those files. For a sample you named by id the share says little: decide from what was wrong whether the rest of the file needs a pass.

## The guide against itself

The second pass compares a record with its source. It cannot see two records that contradict each other, or a record that contradicts a recipe or a business rule: each can be right by its own source and an agent can still not follow both. So the guide is read against itself, by an agent that wrote none of the records where you can start one.

1. Run `node <skill-dir>/scripts/guide.mjs contradictions`. It says what to read: everything the first time, afterwards the records and recipes that changed since the last read. It also prints the id of this listing, which the reader gets with its task.
2. The reader reads every file under `src/guide/` except `code/`, and the business rules of the operations the recipes call (`business-rules/` in the plugin). On a later read it takes each changed record and recipe and reads it against the part it is in, the recipes, and the records its statement touches.
3. For each pair of statements that cannot both be followed, it adds a line to `guide-work/contradictions.jsonl`. `a` and `b` are record ids, `recipe:<file name>` or `rule:<business rule id>`:

   ```json
   {"a": "11.4.1", "b": "recipe:01-start-a-subscription", "what": "the record gives access on the webhook alone, and step 4 of the recipe reads the status first", "resolved": null, "reader": "a subagent that wrote none of the records", "date": "2026-12-24"}
   ```

4. Resolve each pair from the sources of both sides, then put one line of what you changed in its `resolved`:
   - one side is wrong: correct or remove that record (a file of changes, `running-again.md`), or correct the business rule with its own skill;
   - both follow their sources, and the sources disagree: keep one record, and say in its `conflict` which sources disagree and which it follows (*When sources disagree*);
   - the sources do not settle it: it is a question for the provider. `resolved` stays `null` until the answer is in, and `check --final` refuses the guide meanwhile.
5. After every read, whether or not it found a pair, the reader adds `{"read": true, "listed": "<the id>", "reader": "...", "date": "..."}` to the file. `guide.mjs contradictions` records the read with the guide as it was at that listing, so every record changed since, the resolutions included, is listed for the next read. The reads end when one finds no pair and nothing has changed since its listing.

What counts as a pair:

- An adapter that is stricter than the general text is not a contradiction when the general text points to the adapter.
- Two facts that differ are a pair also when both lead to the same action: one of them is wrong.
- One record can contradict itself. Write it with `a` equal to `b`.

A record that changes later, in the code review or after a blind run, is read again the same way: `check --final` refuses the guide while a record or a recipe changed after the last read.
