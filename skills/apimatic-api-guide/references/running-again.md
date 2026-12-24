# Running it again

A guide is run again when the definition, the docs, the provider's site, the SDK or this skill changes, or when the user asks to update it. The project already holds `guide-work/` and `src/guide/`. Ids never change, and new records take the next free number.

## The order

1. Run `guide.mjs facts` and compare the new `spec-facts.md` with what the records say. Do Step 3 (the SDK check) again when the definition or the SDK changed.
2. Fetch every `web` source again and replace its snapshot.
3. Run `guide.mjs quotes`. Each error names a record whose quote is gone: read the source again and fix the record, or remove it. `quotes` also corrects the `line` of every `spec` and `docs` source whose quote moved, which happens with each change to the definition.
4. Read the item cards again when the skill is newer than the last run, and revisit the answers in `applies.jsonl` that the changes touch. Add records and recipes for what is new, as in Steps 4 to 8.
5. Type-check and test the code again against the current SDK.
6. Then Steps 9 to 13. `guide.mjs codecheck`, `guide.mjs contradictions` and `guide.mjs blind` list what the changes made stale.

## Changing records that exist

Never edit a records file by hand while another agent may be writing to it. Each agent, yourself included, writes its changes to a file of its own under `guide-work/changes/`, one JSON object per line:

```json
{"id": "6.2.1", "set": {"statement": "Lists return 50 items by default and 100 at most, newest first", "fields": {"default_page_size": 50, "max_page_size": 100}}}
{"id": "10.4.1", "remove": "The support page no longer asks for the request id"}
```

- `set` replaces each field it names, whole: to change one entry of `fields` or to add one source, give all of `fields` or all of `sources`.
- `remove` leaves the id in place with the reason, so the number is never used again.
- `id` and `item` cannot be set. A fact that belongs to another item is removed and written as a new record.

Then run `node <skill-dir>/scripts/guide.mjs change guide-work/changes/*.jsonl`. It applies all of the files together or nothing: two changes to the same field of one record are refused, and so is a result that is not a valid record. Keep the files; they are the history of the run.

New records need no changes file. Each agent appends them, without an id, to a records file of its own (`guide-work/records/<group>-<run>.jsonl`), and `write` gives the ids. Before `write`, you merge these files: agents that read different pages write the same fact twice, and a record that repeats a business rule is not a record. A duplicate is cheap to delete while it has no id; once it has one it can only be removed.

## Working files of earlier runs

- `blind-tests.jsonl`, `code-review.jsonl` and `contradictions.jsonl` keep every line. Only the newest line of a recipe, a record or a step is judged, so an old line never has to be removed or rewritten, also when this skill has since renamed a criterion.
- `review.jsonl` keeps every verdict. `review` marks each one it applies and never applies it twice, so a later pass adds its lines to the same file.
- Scripts an agent writes for one run go to a folder of its own, `guide-work/scratch/<group>/`. Two agents that share a folder overwrite each other's files.
