---
name: apimatic-business-rules
description: Use when a user wants the business rules of their API written down for its Context Plugin, meaning the rules its own API definition (src/spec/) and docs (src/content/) state that the definition's schema cannot express, filed by API operation in the src/rules/ folder of an APIMatic project (rules.md, every-request.md, background.md, operations/<area>.md), plus the docs pages no rule can carry (a workflow across operations, another system's API such as one to migrate from, the product's UI) copied into src/rules/business-context/. Also use when the user asks to update those rule files after the API definition or docs changed, asks to check or fix them, or asks how to add business rules to a Context Plugin.
---

# APIMatic Business Rules

Find the business rules that an API's own definition (`src/spec/`) and docs (`src/content/`) state, and write them into `src/rules/`, each under the API operation (endpoint) it governs. When the user generates a Context Plugin (`apimatic plugin generate`, in the `apimatic-portal` skill), APIMatic copies `src/rules/` into the plugin as `business-rules/`, and the plugin's planning step reads the rules of every operation the integration uses. Docs pages whose knowledge is not about one operation (a migration from another tool, a workflow across operations, the product's UI) go into `src/rules/business-context/` as they are, so it reaches the plugin too. The skill body IS the instructions: do every step yourself; ask the user only where a step says to.

A **business rule** is logic the API applies that the API definition's schema cannot express: a field required only in some case, an action refused in some state, a call that must come first, a setting that must be on, a side effect, a value the server computes, a limit, what an error means. A rule written only in a description is still a business rule. Each rule says what an app calling the API must do about it.

**The rules come only from the API definition and the docs.** Nothing here calls the API to test them. The skill assumes the docs and the definition are accurate and up to date with the live API (what its sandbox does), and tells the user so in its report.

## When to Use

- The user wants their API's business rules written down, or wants them in their Context Plugin
- The API definition or the docs changed and the rules need to follow
- The user asks to check or fix `src/rules/`, or how business rules get into a Context Plugin

**When NOT to use:** changing the API definition or the docs themselves, beyond the validation fixes the user agrees to in Step 1; generating SDKs, portals or the plugin (the `apimatic-sdk` and `apimatic-portal` skills).

## Prerequisites

- Node.js 24 or later (for `scripts/rules.mjs`; it has no dependencies)
- An APIMatic project: a directory that contains `src/`, with the API definition in `src/spec/` (OpenAPI 3 or Swagger 2, JSON or YAML: one file, one split across files, or one per folder that an `APIMATIC-META.json` merges) and the portal docs, if there are any, in `src/content/`.
- The APIMatic CLI, logged in (`apimatic auth login`), for Step 1: `apimatic api validate`, and `rules.mjs merged` when an `APIMATIC-META.json` merges APIs

`<skill-dir>` below is the directory holding this `SKILL.md`. Run every command from the project root (the directory that *contains* `src/`), never from inside `src/`.

## What goes where

```
src/
  spec/                      read: the API definition, or the ones APIMATIC-META.json merges
  content/                   read: the docs
  rules/                     written by `rules.mjs write`, never by hand; all of it is published in the plugin
    rules.md                 the index
    every-request.md         rules for every request
    background.md            rules for jobs the API runs on its own, when there are any
    operations/<area>.md     one file per area (tag), one section per operation, headed with its route
    business-context/        docs pages no rule can carry, copied as they are, at their path under content/
rules-work/                  your working files: outside src/, so they are never uploaded or published
  merged/                    the merged API's operations and names, from `rules.mjs merged`
  groups.md                  the groups, and what each one reads
  records/<group>.jsonl      one record per rule, with the exact quote it comes from
  business-context.jsonl     the pages to copy into business-context/, and what each one covers
  spec-<group>.txt           what the API definition says about the group's operations
  sample.jsonl, review-*.jsonl   the second pass
```

The records are the source of `src/rules/`; the next run builds on them. Keep `rules-work/`.

## Red Flags — STOP and re-read the relevant section

- About to write a rule that no file in `src/spec/` or `src/content/` states, or to "complete" one from what you know about this API or a similar one → a rule counts only if one of those files states it. If you are unsure whether a file states something, it does not
- About to read anything else for rules (the web, the user's code, other folders, the live API) → only `src/spec/` and `src/content/`
- About to record what the schema already states (a type, `required`, an enum, a format, a minimum or maximum, a pattern, `readOnly`) → not a business rule, unless the text adds a condition the schema cannot express (see `references/extracting.md`)
- About to put anything into `src/rules/` yourself, or to write keys, tokens, account or site ids into a rule → everything in `src/rules/` is published in the Context Plugin. Only `rules.mjs write` writes there; working files go in `rules-work/`
- About to leave knowledge out of the plugin because it names no operation of the definition (a migration from another tool, that tool's API, a mapping, a workflow across operations, the product's UI) → list its page as business context (Step 4), never a rule
- About to leave a rule unplaced because only a business context page states it (a migration or import guide), or because the definition does not show it → a rule about an operation the definition has is always a record; the copied page does not file it under that operation
- About to write, trim or summarise a business context page → `write` copies the page whole, as it is; list it or leave it out
- About to write a quote from memory or in your own words → copy it exactly from the file; `rules.mjs quotes` checks every one
- About to edit a file in `src/rules/` → change the records, then run `rules.mjs write`
- About to give a record an id, or change or reuse one → `rules.mjs write` gives ids; they are permanent
- About to stop a group after some of its operations → every operation and every page of the group, not a sample
- About to invent an operation name, area or heading, or to file a rule under an operation `ops` lists as not in the merged API → take them from `rules.mjs ops`; an operation the import removes reaches no SDK and no plugin
- About to finish while `rules.mjs quotes` or `rules.mjs check` reports an error → fix every error first

## Communication Guidelines

- Tell the user what you are doing in plain words ("Reading the Subscriptions operations", "Checking a sample of the rules"). Do not show script output, records or rule lines unless they ask.
- When a file can't be read, say which one and why in one line, and carry on.
- Ask nothing until the report, unless Step 1 says to. Collect your questions and ask them once.

## Workflow

### Step 1: Look at the project

1. Find the project root (the directory containing `src/`).
2. Run `apimatic api validate` there. Three kinds of finding, at any level (Blocking, Error or Warning), get in the way of the rules: a reference it cannot resolve, a duplicate operationId within one definition (the rules of either operation are filed under both) and an operationId that does not follow the naming conventions (`rules.mjs` stops on one). If it reports any of them, ask the user one short question: for each kind found, one line with how many, an example and what it does to the rules, then whether to fix them in `src/spec/` or go on with the definition as it is. Show none of its other findings. With a yes, make the smallest fix, such as renaming the second of two duplicate operationIds, run it again, and file any record that names a renamed operationId under the operation it is about. With a no, leave `src/spec/` as it is and go on; only an operationId `rules.mjs` stops on cannot be left, so say in the question that the rules cannot be written without that fix. Write the answer into `rules-work/groups.md`, and on a re-run ask only about findings it does not record. If it cannot run, say why in one line and go on.
3. Run `node <skill-dir>/scripts/rules.mjs ops`. It prints every operation of the API definition by area: the file its rules go in, the section heading, and the name records file it under (the name after `name it`, else the operationId). When an `APIMATIC-META.json` in `src/spec/` merges APIs, it first asks you to run `node <skill-dir>/scripts/rules.mjs merged`, and again whenever `src/spec/` changes: APIMatic merges the definitions as SDK generation does, so the operations and their names are the ones the SDKs and the plugin have, while every rule still comes from the definitions' own files. When it warns that a definition at the top of `src/spec/` is left out, ask the user, with the question in item 2, whether to merge it first (each definition in a folder of its own, beside an `APIMATIC-META.json` whose `MergeConfiguration` has `MergeApis` true) or go on without it. If it fails, tell the user what it said and stop.
4. List the docs: every `.md` and `.mdx` file under `src/content/`.
5. If `rules-work/records/` exists, this is a re-run: go to *Running it again*.
6. If `src/rules/` already holds files, someone wrote rules another way: `write` would replace them. Ask the user before going on.

### Step 2: Plan the groups

Split the operations into groups by area, about 20 to 40 operations each: put small areas together; a large area can be a group on its own. Add one group named `general` for the rules no single operation owns: rules for every request (authentication, keys, base URLs and sites, rate and concurrency limits, request and response formats, dates and times, paging in general, duplicate prevention, errors in general) and jobs the API runs on its own (renewals, retries, expiries, webhook delivery, scheduled changes). With definitions merged by an `APIMATIC-META.json`, what the top of one definition states (its servers, security schemes and scopes, limits) holds only for that definition's operations, which `spec info` lists: `general` writes such a rule too, filed under each of them, and for every request only when every definition states it.

Give every docs page to a group: a page about one area's operations (a tutorial, a guide to one resource) to that area's group; a page about the API as a whole to `general`. A page can go to more than one group. Write the plan to `rules-work/groups.md`: each group's name, its areas and its pages.

### Step 3: Extract the rules, group by group

First, for each group, write what the API definition says about its operations: `node <skill-dir>/scripts/rules.mjs spec <area>... > rules-work/spec-<group>.txt` (for `general`: `spec info`). Then each group follows `references/extracting.md` and writes its records to `rules-work/records/<group>.jsonl` in the format of `references/record-format.md`.

- **If you can start subagents** (in Claude Code, the Agent tool), give each group to its own subagent, up to four at a time. Tell it the project root, the full paths of `<skill-dir>/references/extracting.md`, `<skill-dir>/references/record-format.md` and `<skill-dir>/scripts/rules.mjs`, its group's name, areas, pages and `spec-<group>.txt`, and that it must read both references first. A subagent needs only to read and write files; when it cannot run commands, you run `quotes` for it in Step 4.
- **Otherwise** do the groups yourself, one after another, reading `references/extracting.md` and `references/record-format.md` first.

### Step 4: Check the quotes, choose the business context, then write

1. Run `node <skill-dir>/scripts/rules.mjs quotes`. Fix every error: copy the quote again, exactly, from the file, or drop the record if the file does not state the rule. Then run it again until it prints `OK`.
2. Read each "no record cites" warning. It is fine when that page states no business rule; otherwise read the page and record its rules, even when it is business context too (next item).
3. Choose the business context: the docs pages that hold knowledge an app needs but no rule can carry, because it is not about one operation of the definition. Such a page describes a workflow across operations (a migration, an import, an onboarding), another system's API (a tool to migrate from, a partner), a mapping between that system and this API, or the product's UI (its widgets, embeds or components). The statements the groups could not place, in `rules-work/groups.md`, point to them. List each page in `rules-work/business-context.jsonl`, one line per page, with what it covers in one line:

   ```json
   {"page": "content/guides/migrate-from-acme.md", "covers": "Moving boards and posts from Acme: reading Acme's API, the field mapping and the order of the calls"}
   ```

   Listing a page never stands in for its records: a page that also states business rules of this API has records and is business context too. Leave out a page whose knowledge the records already carry, a page with nothing an app needs (marketing, plans for the future), and a page that holds keys, tokens, account or site ids: `write` copies each listed page whole, as it is, and everything in `src/rules/` is published. With no such page, write no file.
4. Run `node <skill-dir>/scripts/rules.mjs write`. It gives every new record its id, writes `src/rules/`, and copies the business context pages into `src/rules/business-context/` at their path under `content/`, with a table of them in `rules.md`, the index the plugin's planning step opens first.

### Step 5: Merge duplicates

A rule stated where two groups read it (a shared parameter, a reused schema, a general page) gets recorded twice.

1. Run `node <skill-dir>/scripts/rules.mjs merge`. It lists pairs of records from different groups that may be one rule: the same quote, or nearly the same condition and outcome.
2. For each pair that is one rule, run `node <skill-dir>/scripts/rules.mjs merge <keep-id> <drop-id>`. The first keeps its id and takes the other's operations and sources; the other is marked removed. When one of them is a rule for every request, keep that one: it already covers every operation, so it stays in `every-request.md` alone. A pair that is two rules (one sentence that states two things) stays as it is.
3. Run `write` again.

### Step 6: The second pass

1. Run `node <skill-dir>/scripts/rules.mjs sample`. It picks 10% of each group's records into `rules-work/sample.jsonl`.
2. Check each one against its sources, as *The second pass* in `references/extracting.md` says, and write the verdicts to `rules-work/review.jsonl`. If you can start subagents, give this to one that wrote none of the records.
3. Run `node <skill-dir>/scripts/rules.mjs review` to apply the verdicts, then `quotes` and `write`.
4. If more than a quarter of one group's sample was corrected or rejected, go through all of that group's records again the same way before you finish.

### Step 7: Check

Run `node <skill-dir>/scripts/rules.mjs check` and fix every error until it prints `OK`. It checks the rule files against the format, the API definition and the records, every quote, that each business context page is an exact copy of its page, and that codegen will add `business-rules/` to the Context Plugin: it does so only when `rules.md`, `every-request.md` and at least one `operations/<area>.md` exist. If no rule governs any operation, tell the user the plugin will not get the folder, business context included. A warning that a business context page links to a page that is not copied: list that page too when the first one needs it.

### Step 8: Report

Tell the user, briefly:

- how many rules, loud and silent (the first line of `src/rules/rules.md`), how many operations have rules, and how many rules are for every request and for background jobs;
- the second pass: how many records were checked, and how many were confirmed, corrected and rejected;
- the docs pages that state no business rule (exactly the pages `check` still warns about), and anything you could not read;
- the business context pages, and the statements about an endpoint the definition does not have that no business context page carries (a rule about an operation it has is a record, never one of these);
- conflicts between the definition and the docs;
- your questions, all together;
- in one line: the rules come only from the API definition and the docs and were not tested against the API; they assume both are accurate and up to date with the live API (its sandbox);
- next: generate the Context Plugin (`apimatic plugin generate`, see the `apimatic-portal` skill) to include them; keep `rules-work/` for the next run.

## Running it again

When the API definition or the docs change, or the user asks to update the rules, do Step 1 first (it sends you here), then:

1. Run `quotes`. Each error names a record whose quote is no longer in its file. Read the file again and either fix the record (its id stays) or remove it: replace the record's line with `{"id": "<its id>", "removed": "<why>"}`.
2. Find the operations and pages that are new or changed: compare `ops` and the files under `src/content/` with `rules-work/groups.md`, and use the files' dates or the project's git history. Extract their rules as in Step 3, adding records to the groups' files. Update `groups.md`, and recheck its notes of statements not placed: one about an operation the definition has is a rule an earlier run missed. A changed business context page is a changed page like any other: extract its rules, and `write` copies it again. Decide about a new page in Step 4.
3. Then Steps 4 to 8. New records take the next free number; ids never change.

## References

- `references/extracting.md`: what a business rule is, how a group reads the API definition and the docs, and the second pass
- `references/record-format.md`: the record, the rule line it becomes, the categories, ids, an example, and the business context list
- `scripts/rules.mjs`: `merged`, `ops`, `spec`, `quotes`, `write`, `merge`, `sample`, `review` and `check`
