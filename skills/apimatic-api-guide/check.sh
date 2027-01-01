#!/usr/bin/env bash
# apimatic-api-guide skill regression checks
# Run from the repo root: bash skills/apimatic-api-guide/check.sh [<project root>...]
#
# With a project root (the directory that contains src/), it also checks that project's records and src/guide/
# with `guide.mjs check`.

set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GUIDE="$SKILL_DIR/scripts/guide.mjs"
EXAMPLE="$SKILL_DIR/examples/project"
PASS=0
FAIL=0

pass() { echo "  PASS  $1"; PASS=$((PASS + 1)); }
fail() { echo "  FAIL  $1"; FAIL=$((FAIL + 1)); }
separator() { echo ""; echo "--- $1 ---"; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# A fresh copy of the example project at $TMP/p.
copy_example() { rm -rf "$TMP/p" && cp -R "$EXAMPLE" "$TMP/p"; }

# Change one record of the copy: a JavaScript expression on `r`, for the record with id $2 in records file $1.
edit_record() {
  node -e '
    const fs = require("fs"); const [file, id, expr] = process.argv.slice(1);
    const lines = fs.readFileSync(file, "utf8").split("\n");
    const i = lines.findIndex((l) => l.trim() && JSON.parse(l).id === id);
    if (i < 0) throw new Error("no record " + id);
    const r = JSON.parse(lines[i]); eval(expr); lines[i] = JSON.stringify(r);
    fs.writeFileSync(file, lines.join("\n"));
  ' "$TMP/p/guide-work/records/$1" "$2" "$3"
}

# Change the copy's one recipe: a JavaScript expression on `r`.
edit_recipe() {
  node -e '
    const fs = require("fs"); const [file, expr] = process.argv.slice(1);
    const r = JSON.parse(fs.readFileSync(file, "utf8")); eval(expr); fs.writeFileSync(file, JSON.stringify(r, null, 2));
  ' "$TMP/p/guide-work/recipes/01-start-a-subscription.json" "$1"
}

# A copy of the example project with one change, then `guide.mjs check` on it; the check must fail.
expect_check_fails() {
  local label="$1" change="$2"
  copy_example
  (cd "$TMP/p" && eval "$change")
  if (cd "$TMP/p" && node "$GUIDE" check > "$TMP/out.txt" 2>&1); then
    fail "check accepts $label"
  else
    pass "check rejects $label"
  fi
}

# A plugin folder shaped like a generated one, at $TMP/plugin.
make_plugin() {
  rm -rf "$TMP/plugin"
  mkdir -p "$TMP/plugin/skills/example-billing-index" "$TMP/plugin/skills/typescript/typescript-integrate-example-billing"
  cat > "$TMP/plugin/skills/example-billing-index/SKILL.md" <<'EOF'
---
name: example-billing-index
description: READ FIRST for any request that mentions Example Billing, its SDK, API, docs or a resource of it. Index of what this plugin provides: Integration, Business rules. Open this skill for where each one starts.
---

# Example Billing plugin index

Pick the row that matches the request and start where it says.

| Provides | What it is for | Start at |
| --- | --- | --- |
| Integration | Code that calls Example Billing. | The integrate skill of the project's language: `typescript-integrate-example-billing` |
| Business rules | Rules the Example Billing API enforces that the spec does not state. | `business-rules/rules.md`, the index of the folder. |
EOF
  echo "# integrate" > "$TMP/plugin/skills/typescript/typescript-integrate-example-billing/SKILL.md"
}

# ─────────────────────────────────────────────
separator "SKILL.md and references"

if grep -qE "^name: apimatic-api-guide$" "$SKILL_DIR/SKILL.md"; then
  pass "SKILL.md: name matches the folder"
else
  fail "SKILL.md: name is not apimatic-api-guide"
fi

# An unquoted ": " in the description makes the front matter invalid YAML, and the skill stops loading.
if grep -E "^description: " "$SKILL_DIR/SKILL.md" | cut -c14- | grep -qF ': '; then
  fail "SKILL.md: the description holds \": \", which breaks the front matter"
else
  pass "SKILL.md: the description is plain YAML"
fi

if [ "$(grep -E "^description: " "$SKILL_DIR/SKILL.md" | cut -c14- | tr -d '\n' | wc -c)" -le 1024 ]; then
  pass "SKILL.md: the description is at most 1,024 characters"
else
  fail "SKILL.md: the description is longer than 1,024 characters"
fi

if grep -qE "Node(\.js)? 24" "$SKILL_DIR/SKILL.md"; then
  pass "SKILL.md: requires Node 24"
else
  fail "SKILL.md: Node 24 requirement missing"
fi

for ref in $(grep -ohE "(references|scripts)/[a-z-]+\.(md|mjs)" "$SKILL_DIR/SKILL.md" "$SKILL_DIR"/references/*.md | sort -u); do
  if [ -f "$SKILL_DIR/$ref" ]; then
    pass "$ref exists"
  else
    fail "a skill file names $ref, which does not exist"
  fi
done

# The skill keeps to the limits it sets for a guide: 5,000 tokens for SKILL.md and 4,000 for any other file,
# estimated as characters divided by four. Carriage returns do not count: git adds them on Windows.
size_of() { tr -d '\r' < "$1" | wc -c; }
if [ "$(size_of "$SKILL_DIR/SKILL.md")" -le 20000 ]; then
  pass "SKILL.md is within 5,000 tokens"
else
  fail "SKILL.md is over 5,000 tokens (about $(( $(size_of "$SKILL_DIR/SKILL.md") / 4 )))"
fi
for f in "$SKILL_DIR"/references/*.md; do
  if [ "$(size_of "$f")" -le 16000 ]; then
    pass "references/$(basename "$f") is within 4,000 tokens"
  else
    fail "references/$(basename "$f") is over 4,000 tokens: split it"
  fi
done

# Every item of the script has one card, and every card is an item.
ITEMS="$(node "$GUIDE" items | tail -n +3 | cut -d'|' -f2 | tr -d ' ' | sort)"
CARDS="$(grep -ohE "^## [0-9]+\.[0-9]+ " "$SKILL_DIR"/references/items-*.md | cut -d' ' -f2 | sort)"
if [ "$ITEMS" = "$CARDS" ]; then
  pass "every item has one card ($(echo "$ITEMS" | wc -l | tr -d ' ') items)"
else
  fail "the items of guide.mjs and the cards in references/items-*.md differ"
fi

# This repository is public: no text of the skill names a host's private material as a source.
if grep -rqiE "system prompt|internal (doc|instruction)s? of" "$SKILL_DIR/SKILL.md" "$SKILL_DIR/references"; then
  fail "the skill points at a host's private material"
else
  pass "the skill names only public sources for hosts"
fi

# ─────────────────────────────────────────────
separator "guide.mjs on the example project"

if node --check "$GUIDE" 2> /dev/null; then
  pass "guide.mjs parses"
else
  fail "guide.mjs does not parse"
fi

copy_example
if (cd "$TMP/p" && node "$GUIDE" facts > /dev/null) && diff <(tr -d '\r' < "$EXAMPLE/guide-work/spec-facts.md") <(tr -d '\r' < "$TMP/p/guide-work/spec-facts.md") > /dev/null; then
  pass "facts rebuilds the example's spec-facts.md unchanged"
else
  fail "facts makes a different spec-facts.md than the example's"
fi

if grep -qF '| `createSubscription` | `POST /subscriptions` |' "$EXAMPLE/guide-work/spec-facts.md" && grep -qF '`Idempotency-Key` (1)' "$EXAMPLE/guide-work/spec-facts.md" && grep -qF 'Webhooks declared: 1' "$EXAMPLE/guide-work/spec-facts.md"; then
  pass "facts lists the operations, the idempotency header and the webhook of a YAML definition"
else
  fail "facts misses an operation, the idempotency header or the webhook"
fi

if grep -qF 'Operations marked deprecated: 0.' "$EXAMPLE/guide-work/spec-facts.md"; then
  pass "facts counts the operations the definition marks deprecated"
else
  fail "facts does not count deprecated operations"
fi

mkdir -p "$TMP/inline/src/spec"
cat > "$TMP/inline/src/spec/api.json" <<'EOF2'
{"openapi":"3.1.0","info":{"title":"I","version":"1"},"paths":{"/a":{"post":{"operationId":"makeA","parameters":[{"name":"f","in":"query","schema":{"type":"object","properties":{"x":{"type":"string","deprecated":true}}}}],"requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"default":{"type":"string","deprecated":true},"shared":{"$ref":"#/components/schemas/S"}},"example":{"deprecated":true}}}}},"responses":{"200":{"$ref":"#/components/responses/Ok"},"201":{"description":"ok","content":{"application/json":{"schema":{"$ref":"#/components/schemas/S"}}}}}}}},"webhooks":{"a.made":{"post":{"requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"was":{"type":"string","deprecated":true}}}}}},"responses":{"200":{"description":"ok"}}}}},"components":{"responses":{"Ok":{"description":"ok","content":{"application/json":{"schema":{"type":"object","properties":{"old":{"type":"string","deprecated":true}}}}}}},"schemas":{"S":{"type":"object","properties":{"gone":{"type":"string","deprecated":true}},"example":{"deprecated":true}}}}}
EOF2
if (cd "$TMP/inline" && node "$GUIDE" facts > /dev/null 2>&1) \
  && grep -qF 'Marks inside schemas (fields, values): 5, in `makeA` (2), `a.made` (1), `Ok` (1), `S` (1).' "$TMP/inline/guide-work/spec-facts.md"; then
  pass "facts counts deprecated marks in schemas written in place, a shared schema once, and none in example data"
else
  fail "facts miscounts the deprecated marks of schemas written in place:"; cat "$TMP/inline/guide-work/spec-facts.md" 2> /dev/null || true
fi

mkdir -p "$TMP/paging/src/spec"
cat > "$TMP/paging/src/spec/api.json" <<'EOF2'
{"openapi":"3.1.0","info":{"title":"P","version":"1"},"paths":{"/a":{"get":{"operationId":"listA","parameters":[{"name":"startCursor","in":"query","schema":{"type":"string"}},{"name":"limit","in":"query","schema":{"type":"integer"}},{"name":"token","in":"query","schema":{"type":"string"}}],"responses":{"200":{"description":"ok"}}}},"/search":{"post":{"operationId":"search","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"start_cursor":{"type":"string"},"sort":{"type":"string"},"query":{"type":"string"}}}}}},"responses":{"200":{"description":"ok"}}}},"/query":{"post":{"operationId":"query","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"pagination":{"type":"object","properties":{"cursor":{"type":"string"},"limit":{"type":"integer"}}}}}}}},"responses":{"200":{"description":"ok"}}}},"/print":{"post":{"operationId":"print","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"page_size":{"type":"string"},"count":{"type":"integer"},"before":{"type":"string"}}}}}},"responses":{"200":{"description":"ok"}}}},"/rules":{"post":{"operationId":"makeRule","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"limit":{"type":"integer"},"after":{"type":"string"},"sort":{"type":"string"}}}}}},"responses":{"200":{"description":"ok"}}}}}}
EOF2
if (cd "$TMP/paging" && node "$GUIDE" facts > /dev/null 2>&1) \
  && grep -qF 'that take them: `limit` (1), `startCursor` (1).' "$TMP/paging/guide-work/spec-facts.md" \
  && grep -qF 'Fields of a request body that look like paging or ordering, with the number of operations that take them: `pagination.cursor` (1), `pagination.limit` (1), `sort` (1), `start_cursor` (1).' "$TMP/paging/guide-work/spec-facts.md"; then
  pass "facts finds a cursor by any common name and paging in a request body, and leaves out a paper size and a limit that is no paging"
else
  fail "facts misses paging or takes other fields for it:"; cat "$TMP/paging/guide-work/spec-facts.md" 2> /dev/null || true
fi

mkdir -p "$TMP/odd/src/spec"
cat > "$TMP/odd/src/spec/api.json" <<'EOF2'
{"openapi":"3.1.0","info":{"title":"O","version":"1"},"paths":{"/a":{"post":{"operationId":"makeA","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"old":{"type":"string","deprecated":true}},"allOf":{}}}}},"callbacks":{"done":{"{$request.body#/url}":{"$ref":"#/paths/~1a"}}},"responses":{"200":{"description":"ok"}}}},"/b":{"$ref":"#/components/pathItems/B"},"/c":{"$ref":"#/components/pathItems/B"},"/find":{"post":{"operationId":"find","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"offset":{"type":"integer"},"limit":{"type":"integer"}}}}}},"responses":{"200":{"description":"ok"}}}}},"components":{"pathItems":{"B":{"post":{"operationId":"makeB","requestBody":{"content":{"application/json":{"schema":{"type":"object","properties":{"old":{"type":"string","deprecated":true}}}}}},"responses":{"200":{"description":"ok"}}}}}}}
EOF2
if (cd "$TMP/odd" && node "$GUIDE" facts > "$TMP/out.txt" 2>&1) && grep -qF 'Marks inside schemas (fields, values): 2,' "$TMP/odd/guide-work/spec-facts.md" && grep -qF 'take them: `limit` (1), `offset` (1).' "$TMP/odd/guide-work/spec-facts.md"; then
  pass "facts ends on a callback that leads back to its path and on a malformed allOf, counts a shared path once, and finds limit with offset in a body"
else
  fail "facts fails on a callback cycle, a malformed allOf, a shared path or limit with offset:"; cat "$TMP/out.txt"
fi

mkdir -p "$TMP/form/src/spec"
cat > "$TMP/form/src/spec/api.json" <<'EOF2'
{"swagger":"2.0","info":{"title":"S","version":"1"},"paths":{"/find":{"post":{"operationId":"find","parameters":[{"name":"cursor","in":"formData","type":"string"},{"name":"limit","in":"formData","type":"integer"}],"responses":{"200":{"description":"ok"}}}}}}
EOF2
if (cd "$TMP/form" && node "$GUIDE" facts > "$TMP/out.txt" 2>&1) && grep -qF 'take them: `cursor` (1), `limit` (1).' "$TMP/form/guide-work/spec-facts.md"; then
  pass "facts finds paging in the form fields of a Swagger 2 definition"
else
  fail "facts misses paging in form fields:"; cat "$TMP/out.txt"
fi

if grep -qF 'several servers and has no `x-server-configuration`' "$EXAMPLE/guide-work/spec-facts.md"; then
  pass "facts warns when several servers come without environments"
else
  fail "facts does not warn about servers without environments"
fi

mkdir -p "$TMP/w/src/spec"
cat > "$TMP/w/src/spec/api.json" <<'EOF2'
{"openapi": "3.1.0", "info": {"title": "W", "version": "1"}, "paths": {"/a": {"get": {"operationId": "getA", "x-permissions": [], "responses": {"200": {"description": "ok"}}},
   "patch": {"operationId": "updateA", "requestBody": {"content": {"application/json": {"schema": {"$ref": "#/components/schemas/ThingUpdate"}}}}, "responses": {"200": {"description": "ok"}}}},
   "/a/{id}/pause": {"post": {"operationId": "pauseA", "requestBody": {"content": {"application/json": {"schema": {"type": "object", "properties": {"on_resume": {"type": "string", "default": "new_period"}}}}}}, "responses": {"200": {"description": "ok"}}}}},
 "webhooks": {"thing.created": {"post": {"requestBody": {"content": {"application/json": {"schema": {"type": "object", "properties": {"event_type": {"type": "string", "enum": ["thing.created", "thing.deleted"]}}}}}}, "responses": {"200": {"description": "ok"}}}},
              "thing.deleted": {"post": {"requestBody": {"content": {"application/json": {"schema": {"type": "object", "properties": {"event_type": {"type": "string", "enum": ["thing.deleted"]}}}}}}, "responses": {"200": {"description": "ok"}}}}},
 "components": {"schemas": {"ThingUpdate": {"type": "object", "properties": {"name": {"type": "string"}, "tax_mode": {"type": "string", "default": "account"}, "l1": {"type": "object", "properties": {"l2": {"allOf": [{"type": "object", "properties": {"l3": {"type": "object", "properties": {"l4": {"oneOf": [{"type": "object", "properties": {"l5": {"type": "object", "properties": {"trial": {"type": "object", "properties": {"requires_card": {"type": "boolean", "default": true}}}}}}}]}}}}}]}}}}}, "Thing": {"type": "object", "properties": {"old": {"type": "string", "deprecated": true}, "kind": {"type": "string", "x-enum-deprecated": ["legacy"]}}}}}}
EOF2
if (cd "$TMP/w" && node "$GUIDE" facts > /dev/null 2>&1) \
  && grep -qF 'in 1 webhook the field that names the event allows other events' "$TMP/w/guide-work/spec-facts.md" \
  && grep -qF 'Marks inside schemas (fields, values): 2' "$TMP/w/guide-work/spec-facts.md" \
  && grep -qF '1 update operation (PATCH or PUT) declares a default for a field of the request body: `updateA` (tax_mode, l1.l2.l3.l4.l5.trial.requires_card)' "$TMP/w/guide-work/spec-facts.md" \
  && grep -qF '1 POST operation on an existing object declares a default for a field of the request body: `pauseA` (on_resume)' "$TMP/w/guide-work/spec-facts.md" \
  && ! grep -qF 'name at least one scope in an extension' "$TMP/w/guide-work/spec-facts.md"; then
  pass "facts warns about a webhook that lists other events' names and about updates and actions that declare defaults, however deep, counts deprecated marks in schemas, and ignores an empty scope list"
else
  fail "facts misses the webhook warning, the schema marks or counts an empty scope list:"; cat "$TMP/w/guide-work/spec-facts.md" 2> /dev/null || true
fi

if (cd "$EXAMPLE" && node "$GUIDE" quotes > "$TMP/out.txt" 2>&1); then
  pass "quotes finds every quote of the example"
else
  fail "quotes fails on the example:"; cat "$TMP/out.txt"
fi

if (cd "$EXAMPLE" && node "$GUIDE" check > "$TMP/out.txt" 2>&1) && grep -q '^OK: ' "$TMP/out.txt"; then
  pass "check passes on the example"
else
  fail "check fails on the example:"; cat "$TMP/out.txt"
fi

copy_example
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
if diff -r <(cd "$EXAMPLE/src/guide" && find . -type f | sort | xargs cat | tr -d '\r') <(cd "$TMP/p/src/guide" && find . -type f | sort | xargs cat | tr -d '\r') > /dev/null; then
  pass "write rebuilds the example's src/guide/ unchanged, and leaves code/ alone"
else
  fail "write makes a different src/guide/ than the example's"
fi

copy_example
for f in "$TMP"/p/guide-work/records/*.jsonl; do
  node -e 'const fs=require("fs"); const f=process.argv[1]; fs.writeFileSync(f, fs.readFileSync(f,"utf8").split("\n").map(l => l.trim() ? JSON.stringify((({id, ...r}) => r)(JSON.parse(l))) : l).join("\n"))' "$f"
done
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
if diff <(cat "$EXAMPLE"/guide-work/records/*.jsonl | tr -d '\r') <(cat "$TMP"/p/guide-work/records/*.jsonl | tr -d '\r') > /dev/null; then
  pass "write gives records without ids the example's ids"
else
  fail "write gives records without ids different ids"
fi

# ─────────────────────────────────────────────
separator "what check refuses"

expect_check_fails "a quote that is not in its file" \
  'edit_record access.jsonl 3.4.1 "r.sources[0].quote = \"Keys may be used in a browser.\""'
expect_check_fails "a web quote that is not in its snapshot" \
  'edit_record decide.jsonl 1.4.1 "r.sources[0].quote = \"Each successful charge costs 9% of its amount.\""'
expect_check_fails "a record with no source" \
  'edit_record access.jsonl 3.4.1 "r.sources = []"'
expect_check_fails "evidence that its sources do not give" \
  'edit_record access.jsonl 3.4.1 "r.evidence = \"observed\""'
expect_check_fails "a live source in production without approval" \
  'edit_record lifecycle.jsonl 8.4.1 "r.sources[0].environment = \"production\""'
expect_check_fails "a live source whose evidence file is missing" \
  'rm guide-work/live/list-customers-limit-1.json'
expect_check_fails "a scope that is no operation" \
  'edit_record calls-responses.jsonl 6.5.1 "r.scope = [\"createInvoice\"]"'
expect_check_fails "a host record that also names the API" \
  'edit_record access.jsonl 3.6.2 "r.scope = [\"host:acme-cloud\", \"api\"]"'
expect_check_fails "a changed id" \
  'edit_record access.jsonl 3.4.1 "r.id = \"3.4.7\"; r.item = \"3.1\""'
expect_check_fails "a record that holds a secret" \
  'edit_record access.jsonl 3.4.1 "r.statement = \"Use the header Authorization: Bearer abcdefghijklmnopqrstuvwxyz0123456789\""'
# An edited record is refused anyway until "write" has run, so these look at the message.
copy_example
(cd "$TMP/p" && edit_record access.jsonl 3.4.1 'r.statement = "The key looks like ntn_" + "4f7Kq2Zx9LmB3vTn8RwYc6Hd"' && node "$GUIDE" check > "$TMP/out.txt" 2>&1) || true
if grep -qF 'looks like it holds a secret' "$TMP/out.txt"; then
  pass "check finds a token by its provider's prefix"
else
  fail "check misses a token with a provider's prefix:"; cat "$TMP/out.txt"
fi
copy_example
(cd "$TMP/p" && edit_record access.jsonl 3.4.1 'r.statement = "The key looks like zq81-made-up-value-5530"' && EXAMPLE_BILLING_API_KEY=zq81-made-up-value-5530 node "$GUIDE" check > "$TMP/out.txt" 2>&1) || true
if grep -qF 'looks like it holds a secret (the value of EXAMPLE_BILLING_API_KEY;' "$TMP/out.txt" && ! grep -qF 'zq81-made-up-value-5530' "$TMP/out.txt"; then
  pass "check finds the value of a credential variable the guide names, and prints only the name"
else
  fail "check misses the value of a credential variable, or prints it:"; cat "$TMP/out.txt"
fi
copy_example
(cd "$TMP/p" && edit_record access.jsonl 3.4.1 'r.conflict = "Keys look like ntn_xxxxxxxxxxxxxxxxxxxxxxxx or secret_your_token_goes_here; the field is secret_access_key_identifier, the host auth2.example-billing.com, the id acct-1234567890-main, and EXAMPLE_TOKEN_HOST names the host"' && node "$GUIDE" write > /dev/null)
if (cd "$TMP/p" && EXAMPLE_BILLING_API_KEY=customers EXAMPLE_BILLING_ENV=sandbox EXAMPLE_TOKEN_HOST=auth2.example-billing.com UNRELATED_API_KEY=acct-1234567890-main node "$GUIDE" check > "$TMP/out.txt" 2>&1); then
  pass "check accepts placeholders, a credential variable that holds a plain word, a variable that holds a host, and variables the guide does not name"
else
  fail "check takes a placeholder, a plain word or a host for a secret:"; cat "$TMP/out.txt"
fi
echo 'The sandbox key is in BILLING_KEY_SANDBOX.' >> "$TMP/p/guide-work/plan.md"
(cd "$TMP/p" && BILLING_KEY_SANDBOX=acct-1234567890-main node "$GUIDE" check > "$TMP/out.txt" 2>&1) || true
if grep -qF 'the value of BILLING_KEY_SANDBOX' "$TMP/out.txt"; then
  pass "check finds the value of a credential variable only the plan names"
else
  fail "check misses a credential variable the plan names:"; cat "$TMP/out.txt"
fi
expect_check_fails "an item with no answer" \
  'grep -v "\"item\": \"6.2\"" guide-work/applies.jsonl > a.tmp && mv a.tmp guide-work/applies.jsonl'
expect_check_fails "an unknown item, outside --draft" \
  'sed -i.bak "s/{\"item\": \"9.3\", \"applies\": \"no\", \"reason\": \"[^\"]*\"}/{\"item\": \"9.3\", \"applies\": \"unknown\", \"question\": \"Is anything reviewed before live use?\"}/" guide-work/applies.jsonl && grep -q unknown guide-work/applies.jsonl'
expect_check_fails "an item that applies and has no record" \
  'sed -i.bak "s/{\"item\": \"9.3\", \"applies\": \"no\", \"reason\": \"[^\"]*\"}/{\"item\": \"9.3\", \"applies\": \"yes\"}/" guide-work/applies.jsonl'
expect_check_fails "an item answered no that has a record" \
  'sed -i.bak "s/{\"item\": \"8.1\", \"applies\": \"yes\"}/{\"item\": \"8.1\", \"applies\": \"no\", \"reason\": \"no sandbox\"}/" guide-work/applies.jsonl'
expect_check_fails "a recipe step on an operation the definition lacks" \
  'edit_recipe "r.steps[0].operation = \"createInvoice\""'
expect_check_fails "a recipe input taken from a later step" \
  'edit_recipe "r.steps[0].inputs.email = \"step 2: id\""'
expect_check_fails "a recipe that names a code file that does not exist" \
  'edit_recipe "r.code.typescript.push(\"templates/webhooks.ts\")"'
expect_check_fails "no record of the goals the API cannot serve" \
  'edit_record decide.jsonl 7.9.2 "delete r.fields.not_served"'
expect_check_fails "a record with pattern evidence and no pattern source" \
  'edit_record lifecycle.jsonl 5.4.1 "r.sources = [{kind: \"authored\", author: \"a\", date: \"2026-12-24\", question: \"q\"}]"'
expect_check_fails "a pattern source without a reason" \
  'edit_record lifecycle.jsonl 5.4.1 "delete r.sources[0].reason"'
expect_check_fails "a record whose only source is a pattern, marked as stated" \
  'edit_record lifecycle.jsonl 5.4.1 "r.evidence = \"stated\""'
expect_check_fails "an empty list of goals the API cannot serve, which would publish nothing" \
  'edit_record decide.jsonl 7.9.2 "r.fields.not_served = []"'
expect_check_fails "a rule of single operations (item 13.1) that names no operation" \
  'echo "{\"item\": \"13.1\", \"variant\": \"a refusal\", \"scope\": [\"api\"], \"statement\": \"A plan that has subscribers cannot be deleted\", \"evidence\": \"stated\", \"sources\": [{\"kind\": \"docs\", \"path\": \"content/guides/subscriptions.md\", \"quote\": \"wait for the \`subscription.activated\` webhook\"}]}" >> guide-work/records/decide.jsonl && sed -i.bak "s/{\"item\": \"13.1\", \"applies\": \"no\", \"reason\": \"[^\"]*\"}/{\"item\": \"13.1\", \"applies\": \"yes\"}/" guide-work/applies.jsonl'
expect_check_fails "a not_served entry without what to do instead" \
  'edit_record decide.jsonl 7.9.2 "r.fields.not_served = [{goal: \"take a one-time payment\"}]"'
expect_check_fails "a recipe that names a record that does not exist" \
  'edit_recipe "r.records = [\"6.5.9\"]"'
expect_check_fails "a recipe no goal leads to" \
  'edit_record decide.jsonl 7.9.1 "delete r.fields.recipe"'
expect_check_fails "a file of src/guide/ edited by hand" \
  'echo "- An extra line." >> src/guide/access.md'
expect_check_fails "a file in src/guide/ that no record makes" \
  'echo "notes" > src/guide/notes.md'
expect_check_fails "a code file without a purpose line" \
  'echo "export const x = 1;" > src/guide/code/typescript/templates/extra.ts'
expect_check_fails "a code folder that is not templates, scripts or tests" \
  'mkdir src/guide/code/typescript/lib && echo "// purpose: x" > src/guide/code/typescript/lib/a.ts'

copy_example
printf '\n<script src="https://cdn.example-billing.test/v2/billing.js"></script>\n' >> "$TMP/p/src/content/guides/subscriptions.md"
edit_record events.jsonl 7.3.1 'r.sources.push({kind: "docs", path: "content/guides/subscriptions.md", line: null, quote: "<script src=\"https://cdn.example-billing.test/v2/billing.js\"></script>"})'
if (cd "$TMP/p" && node "$GUIDE" quotes > "$TMP/out.txt" 2>&1); then
  pass "quotes finds a quote that is itself markup"
else
  fail "quotes does not find a quote that is itself markup:"; cat "$TMP/out.txt"
fi

copy_example
sed -i.bak 's/{"item": "9.3", "applies": "no", "reason": "[^"]*"}/{"item": "9.3", "applies": "unknown", "question": "Is anything reviewed before live use?"}/' "$TMP/p/guide-work/applies.jsonl"
rm -f "$TMP/p/guide-work/applies.jsonl.bak"
make_plugin
if (cd "$TMP/p" && node "$GUIDE" write > /dev/null && node "$GUIDE" check --draft > "$TMP/out.txt" 2>&1) && grep -qF '1 item still unknown: 9.3' "$TMP/out.txt" \
  && ! (cd "$TMP/p" && node "$GUIDE" assemble --plugin "$TMP/plugin" > /dev/null 2>&1) && (cd "$TMP/p" && node "$GUIDE" assemble --draft --plugin "$TMP/plugin" > /dev/null 2>&1) \
  && ! (cd "$TMP/p" && node "$GUIDE" check --final > /dev/null 2>&1); then
  pass "check --draft and assemble --draft allow an unknown item, and check --final does not"
else
  fail "check --draft does not allow an unknown item:"; cat "$TMP/out.txt"
fi

copy_example
sed -i.bak 's/{"item": "9.3", "applies": "no", "reason": "\([^"]*\)"}/{"item": "9.3", "applies": "no", "reason": "REASON-NOT-PUBLISHED"}/' "$TMP/p/guide-work/applies.jsonl"
edit_record decide.jsonl 7.9.2 'r.removed = "test"; for (const k of Object.keys(r)) if (k !== "id" && k !== "removed") delete r[k]'
sed -i.bak 's/{"item": "7.9", "applies": "yes"}/{"item": "7.9", "applies": "yes", "nothing_unserved": "LOOKED-NOT-PUBLISHED"}/' "$TMP/p/guide-work/applies.jsonl"
edit_recipe 'r.inputs = []'
if grep -qF 'REASON-NOT-PUBLISHED' "$TMP/p/guide-work/applies.jsonl" && (cd "$TMP/p" && node "$GUIDE" write > "$TMP/out.txt" 2>&1 && node "$GUIDE" check --draft > "$TMP/out.txt" 2>&1) \
  && ! grep -rqiE 'NOT-PUBLISHED|\| 9\.3 \||\| 5\.1 \||^None\.|n/a|not produced|not answered|do not apply|none beyond' "$TMP/p/src/guide" --include=*.md \
  && ! grep -qF '## Inputs' "$TMP/p/src/guide/recipes/01-start-a-subscription.md" && ! grep -qF 'Permissions' "$TMP/p/src/guide/recipes/01-start-a-subscription.md" && grep -qF '| 7.1 | Sequence several calls' "$TMP/p/src/guide/index.md"; then
  pass "the published guide lists only what it holds: no row for an item answered no or carried elsewhere, and no empty section"
else
  fail "the published guide mentions something it does not hold:"; cat "$TMP/out.txt"; grep -rniE 'NOT-PUBLISHED|\| 9\.3 \||\| 5\.1 \||^None\.|n/a|not produced|not answered|do not apply|none beyond' "$TMP/p/src/guide" --include=*.md | head -5
fi

# ─────────────────────────────────────────────
separator "sizes"

copy_example
node -e '
  const fs = require("fs"); const f = process.argv[1]; const lines = fs.readFileSync(f, "utf8").split("\n").filter(Boolean);
  const base = JSON.parse(lines.find((l) => JSON.parse(l).item === "6.3")); delete base.id;
  for (let k = 0; k < 60; k++) lines.push(JSON.stringify({ ...base, statement: `Error code number ${k} means the request was refused for reason ${k}, and the app shows the message and stops ` + "x".repeat(200) }));
  fs.writeFileSync(f, lines.join("\n") + "\n");
' "$TMP/p/guide-work/records/calls-responses.jsonl"
if (cd "$TMP/p" && node "$GUIDE" write > "$TMP/out.txt" 2>&1) && [ -f "$TMP/p/src/guide/responses-6.2.md" ] && grep -qF 'responses-6.2.md' "$TMP/p/src/guide/responses.md" && grep -qF '`responses-6.2.md`' "$TMP/p/src/guide/index.md" \
  && [ -f "$TMP/p/src/guide/responses-6.3-1.md" ] && [ -f "$TMP/p/src/guide/responses-6.3-2.md" ] && [ ! -f "$TMP/p/src/guide/responses-6.3.md" ] && grep -qF 'responses-6.3-2.md`: 6.3 Recover from errors, part 2 of' "$TMP/p/src/guide/responses.md" \
  && [ "$(wc -c < "$TMP/p/src/guide/responses-6.3-1.md")" -le 16000 ] && ! grep -q '^warning: responses' "$TMP/out.txt"; then
  pass "write splits a part over its limit by item, and an item over the limit into numbered parts"
  make_plugin
  SKILL_OUT="$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md"
  if (cd "$TMP/p" && node "$GUIDE" assemble --draft --plugin "$TMP/plugin" > "$TMP/out.txt" 2>&1) && grep -qE '^- `api-guide/responses\.md`: .' "$SKILL_OUT" && ! grep -qE '^- `api-guide/[^`]*`: *$' "$SKILL_OUT" && ! grep -qF 'responses-6.3-1.md' "$SKILL_OUT"; then
    pass "the guide skill lists a split part once, with its purpose, and not its numbered files"
  else
    fail "the guide skill lists the numbered files of a split part, or a file with no purpose:"; cat "$TMP/out.txt"; grep -F 'api-guide/' "$SKILL_OUT"
  fi
else
  fail "write does not split a part over its limit:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
separator "the second pass"

copy_example
if (cd "$TMP/p" && node "$GUIDE" sample > /dev/null) && [ "$(grep -c . "$TMP/p/guide-work/sample.jsonl")" -ge 22 ]; then
  pass "sample picks five records of every records file, or all of a smaller one"
else
  fail "sample picks too few records"
fi
# An update run checks what it changed: the records it names, and no others.
if (cd "$TMP/p" && node "$GUIDE" sample 6.2.1 6.1.1 > "$TMP/out.txt") && [ "$(grep -c . "$TMP/p/guide-work/sample.jsonl")" -eq 2 ] && grep -qF '"id":"6.2.1"' "$TMP/p/guide-work/sample.jsonl" && grep -qF '"id":"6.1.1"' "$TMP/p/guide-work/sample.jsonl" && grep -qF 'the ones you named' "$TMP/out.txt"; then
  pass "sample takes the records it is given by id, and no others"
else
  fail "sample does not take records by id"; cat "$TMP/out.txt"
fi
if ! (cd "$TMP/p" && node "$GUIDE" sample 6.2.999 > "$TMP/out.txt" 2>&1) && grep -qF 'no record has id 6.2.999' "$TMP/out.txt"; then
  pass "sample refuses an id no record has"
else
  fail "sample accepts an id no record has"; cat "$TMP/out.txt"
fi
# A verdict counts for a record of the sample. The tests below sample the files they judge whole.
sample_whole() { (cd "$TMP/p" && node "$GUIDE" sample calls-responses.jsonl lifecycle.jsonl > /dev/null); }
sample_whole
if [ "$(grep -c '"item":"6\.' "$TMP/p/guide-work/sample.jsonl")" -eq "$(grep -c '"item":"6\.' "$TMP/p/guide-work/records/calls-responses.jsonl")" ] && grep -q '"sampled":"' "$TMP/p/guide-work/sample.jsonl"; then
  pass "sample takes a named records file whole, and notes each record as it was sampled"
else
  fail "sample does not take a named records file whole"
fi
echo '{"id": "6.2.1", "verdict": "corrected", "reason": "test", "corrected": {"variant": "cursor or token"}}' > "$TMP/p/guide-work/review.jsonl"
echo '{"id": "10.4.1", "verdict": "rejected", "reason": "test"}' >> "$TMP/p/guide-work/review.jsonl"
if (cd "$TMP/p" && node "$GUIDE" review > /dev/null) && grep -qF '"variant":"cursor or token"' "$TMP/p/guide-work/records/calls-responses.jsonl" && grep -qF '{"id":"10.4.1","removed":"second pass: test"}' "$TMP/p/guide-work/records/lifecycle.jsonl"; then
  pass "review corrects one record and removes another, keeping their ids"
else
  fail "review does not apply the verdicts"
fi

copy_example
sample_whole
: > "$TMP/p/guide-work/review.jsonl"
for id in 6.1.1 6.3.1 6.4.1; do echo "{\"id\": \"$id\", \"verdict\": \"confirmed\"}" >> "$TMP/p/guide-work/review.jsonl"; done
echo '{"id": "6.5.1", "verdict": "corrected", "reason": "a second page says it too", "corrected": {"conflict": null}}' >> "$TMP/p/guide-work/review.jsonl"
echo '{"id": "6.2.1", "verdict": "corrected", "reason": "the page says 100", "corrected": {"fields": {"max_page_size": 100}}}' >> "$TMP/p/guide-work/review.jsonl"
if (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF '2 corrected (1 in what the record states, 1 in its sources only)' "$TMP/out.txt" && ! grep -q 'more than a quarter' "$TMP/out.txt"; then
  pass "review counts a correction of sources apart from a correction of content"
else
  fail "review does not tell the two kinds of correction apart:"; cat "$TMP/out.txt"
fi
echo '{"id": "6.4.1", "verdict": "corrected", "reason": "later pass", "corrected": {"conflict": "later"}}' >> "$TMP/p/guide-work/review.jsonl"
edit_record calls-responses.jsonl 6.2.1 'r.fields = { max_page_size: 200 }'
if (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF '0 confirmed, 1 corrected' "$TMP/out.txt" && grep -F '"id":"6.2.1"' "$TMP/p/guide-work/records/calls-responses.jsonl" | grep -qF '"max_page_size":200' \
  && ! (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF 'was applied before' "$TMP/out.txt"; then
  pass "review applies each verdict once, so a later pass can add to the same file"
else
  fail "review applied an earlier verdict again:"; cat "$TMP/out.txt"
fi
echo '{"id": "6.1.1", "verdict": "rejected", "reason": "no source states it"}' > "$TMP/p/guide-work/review.jsonl"
echo '{"id": "6.3.1", "verdict": "confirmed", "reason": "test"}' >> "$TMP/p/guide-work/review.jsonl"
if (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF 'calls-responses.jsonl: 1 of 2 sampled records were rejected or wrong in what they state' "$TMP/out.txt"; then
  pass "review names a records file with more than a quarter of its sample wrong"
else
  fail "review does not name the file to check whole:"; cat "$TMP/out.txt"
fi

# A recipe names the records that govern its operations: a rejected one is taken out, or the next "quotes" refuses the recipe.
copy_example
edit_recipe 'r.records = ["6.5.1", "10.4.1"]'
(cd "$TMP/p" && node "$GUIDE" sample 10.4.1 > /dev/null)
echo '{"id": "10.4.1", "verdict": "rejected", "reason": "test"}' > "$TMP/p/guide-work/review.jsonl"
if (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF '1 recipe no longer names a rejected record' "$TMP/out.txt" && ! grep -rqF '10.4.1' "$TMP/p/guide-work/recipes" && grep -rqF '6.5.1' "$TMP/p/guide-work/recipes" && ! (cd "$TMP/p" && node "$GUIDE" quotes 2>&1) | grep -qF 'which is not the id of a record'; then
  pass "review takes a rejected record out of the recipes that name it"
else
  fail "a recipe still names a record that review rejected:"; cat "$TMP/out.txt"
fi

# Verdicts of an earlier pass, from a file written before verdicts were marked: the records are not in today's sample.
copy_example
(cd "$TMP/p" && node "$GUIDE" sample decide.jsonl > /dev/null)
grep -v '"id":"6.2.1"' "$TMP/p/guide-work/sample.jsonl" > "$TMP/s.jsonl" && cp "$TMP/s.jsonl" "$TMP/p/guide-work/sample.jsonl"
echo '{"id": "6.2.1", "verdict": "corrected", "reason": "an old pass", "corrected": {"fields": {"max_page_size": 7}}}' > "$TMP/p/guide-work/review.jsonl"
before="$(cksum < "$TMP/p/guide-work/records/calls-responses.jsonl")"
if ! (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF 'is of an earlier pass' "$TMP/out.txt" && [ "$before" = "$(cksum < "$TMP/p/guide-work/records/calls-responses.jsonl")" ]; then
  pass "review refuses a verdict for a record that is not in the sample, and changes nothing"
else
  fail "review applied a verdict of an earlier pass:"; cat "$TMP/out.txt"
fi

copy_example
sample_whole
edit_record calls-responses.jsonl 6.2.1 'r.fields = { max_page_size: 200 }'
echo '{"id": "6.2.1", "verdict": "corrected", "reason": "the page says 100", "corrected": {"fields": {"max_page_size": 100}}}' > "$TMP/p/guide-work/review.jsonl"
if ! (cd "$TMP/p" && node "$GUIDE" review > "$TMP/out.txt" 2>&1) && grep -qF 'changed after it was sampled' "$TMP/out.txt" && grep -F '"id":"6.2.1"' "$TMP/p/guide-work/records/calls-responses.jsonl" | grep -qF '"max_page_size":200'; then
  pass "review refuses a verdict for a record that changed after it was sampled"
else
  fail "review does not name the file to check whole:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
separator "changes to existing records"

copy_example
mkdir -p "$TMP/p/guide-work/changes"
echo '{"id": "6.2.1", "set": {"statement": "Lists return 50 items by default and 100 at most, newest first"}}' > "$TMP/p/guide-work/changes/a.jsonl"
echo '{"id": "3.6.2", "remove": "the host no longer has that panel"}' > "$TMP/p/guide-work/changes/b.jsonl"
if (cd "$TMP/p" && node "$GUIDE" change guide-work/changes/a.jsonl guide-work/changes/b.jsonl > "$TMP/out.txt" 2>&1) && grep -qF '1 record changed, 1 removed and 0 moved, from 2 files' "$TMP/out.txt" \
  && grep -qF '"statement":"Lists return 50 items by default and 100 at most, newest first"' "$TMP/p/guide-work/records/calls-responses.jsonl" && grep -qF '{"id":"3.6.2","removed":"the host no longer has that panel"}' "$TMP/p/guide-work/records/access.jsonl"; then
  pass "change applies files of changes from several agents"
else
  fail "change does not apply the files:"; cat "$TMP/out.txt"
fi

expect_change_fails() {
  local label="$1"; shift
  copy_example; mkdir -p "$TMP/p/guide-work/changes"
  printf '%s\n' "$1" > "$TMP/p/guide-work/changes/a.jsonl"; printf '%s\n' "${2:-}" > "$TMP/p/guide-work/changes/b.jsonl"
  local before; before="$(cat "$TMP/p/guide-work/records/"*.jsonl | cksum)"
  if ! (cd "$TMP/p" && node "$GUIDE" change guide-work/changes/a.jsonl guide-work/changes/b.jsonl > "$TMP/out.txt" 2>&1) && [ "$before" = "$(cat "$TMP/p/guide-work/records/"*.jsonl | cksum)" ]; then
    pass "change refuses $label, and changes nothing"
  else
    fail "change accepts $label:"; cat "$TMP/out.txt"
  fi
}
expect_change_fails "two changes to the same field of one record" '{"id": "6.2.1", "set": {"statement": "One"}}' '{"id": "6.2.1", "set": {"statement": "Two"}}'
expect_change_fails "a change to a record another file removes" '{"id": "6.2.1", "set": {"statement": "One"}}' '{"id": "6.2.1", "remove": "gone"}'
expect_change_fails "a change to an id no record has" '{"id": "6.2.99", "set": {"statement": "One"}}'
expect_change_fails "a change that leaves a record invalid" '{"id": "6.2.1", "set": {"sources": []}}'
expect_change_fails "a change of a record's item" '{"id": "6.2.1", "set": {"item": "6.3"}}'
expect_change_fails "a new wording of an answer the provider gave, without the answer" '{"id": "11.2.1", "set": {"statement": "Ask the user which plan and which trial to sell"}}'

# A record moves to another item: it gets its new id at once, and the recipe that names it follows.
copy_example; mkdir -p "$TMP/p/guide-work/changes"
sed -i.bak 's/{"item": "13.1", "applies": "no", "reason": "[^"]*"}/{"item": "13.1", "applies": "yes"}/' "$TMP/p/guide-work/applies.jsonl"
edit_recipe 'r.records = ["3.6.2", "6.5.1"]'
echo '{"id": "3.6.2", "move": "13.1", "set": {"scope": ["createSubscription"], "variant": "a refusal"}}' > "$TMP/p/guide-work/changes/a.jsonl"
if (cd "$TMP/p" && node "$GUIDE" change guide-work/changes/a.jsonl > "$TMP/out.txt" 2>&1) && grep -qF 'moved: 3.6.2 is now 13.1.1' "$TMP/out.txt" && grep -qF '{"id":"3.6.2","removed":"moved to 13.1.1"}' "$TMP/p/guide-work/records/"*.jsonl \
  && grep -q '"id":"13.1.1","item":"13.1"' "$TMP/p/guide-work/records/"*.jsonl && grep -qF '"13.1.1"' "$TMP/p/guide-work/recipes/01-start-a-subscription.json" && ! grep -qF '"3.6.2"' "$TMP/p/guide-work/recipes/01-start-a-subscription.json" \
  && (cd "$TMP/p" && node "$GUIDE" write > "$TMP/out.txt" 2>&1) && [ -f "$TMP/p/src/guide/operation-rules.md" ]; then
  pass "change moves a record to another item, and the recipe that names it follows"
else
  fail "change does not move a record:"; cat "$TMP/out.txt"
fi

copy_example; mkdir -p "$TMP/p/guide-work/changes"
edit_recipe 'r.records = ["3.6.2", "6.5.1"]'
echo '{"id": "3.6.2", "remove": "the host no longer has that panel"}' > "$TMP/p/guide-work/changes/a.jsonl"
if (cd "$TMP/p" && node "$GUIDE" change guide-work/changes/a.jsonl > "$TMP/out.txt" 2>&1) && grep -qF '1 recipe updated to follow' "$TMP/out.txt" && ! grep -qF '"3.6.2"' "$TMP/p/guide-work/recipes/01-start-a-subscription.json" && grep -qF '"6.5.1"' "$TMP/p/guide-work/recipes/01-start-a-subscription.json"; then
  pass "change takes a removed record out of the recipes that name it"
else
  fail "change leaves a removed record in a recipe:"; cat "$TMP/out.txt"
fi

copy_example
edit_record calls-responses.jsonl 6.5.1 'r.sources[0].line = 3'
if (cd "$TMP/p" && node "$GUIDE" quotes --check > "$TMP/out.txt" 2>&1) && grep -F '"id":"6.5.1"' "$TMP/p/guide-work/records/calls-responses.jsonl" | grep -qF '"line":3'; then
  pass "quotes --check checks and changes no file"
else
  fail "quotes --check changed a file, or failed:"; cat "$TMP/out.txt"
fi

copy_example
edit_record calls-responses.jsonl 6.5.1 'r.sources[0].line = 3'
if (cd "$TMP/p" && node "$GUIDE" quotes > "$TMP/out.txt" 2>&1) && grep -qF '1 line number of spec and docs sources corrected' "$TMP/out.txt" && grep -F '"id":"6.5.1"' "$TMP/p/guide-work/records/calls-responses.jsonl" | grep -qF '"line":21'; then
  pass "quotes corrects the line of a source whose quote moved"
else
  fail "quotes does not correct a line number:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
separator "the code against the records"

copy_example
if (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -q '^OK: 17 records and recipe steps compared with the code, none contradicted' "$TMP/out.txt"; then
  pass "codecheck accepts the example: every record the code should apply is compared"
else
  fail "codecheck fails on the example:"; cat "$TMP/out.txt"
fi

# Change the copy's code review: a JavaScript expression on `rows`, the parsed lines.
edit_review() {
  node -e '
    const fs = require("fs"); const [file, expr] = process.argv.slice(1);
    // The ids of the listings codecheck has kept, oldest first; LISTED() is the newest.
    const LISTINGS = () => { const f = file.replace("code-review.jsonl", "code-review-listed.json"); return fs.existsSync(f) ? Object.keys(JSON.parse(fs.readFileSync(f, "utf8"))) : []; };
    const LISTED = () => LISTINGS().pop() || "00000000";
    let rows = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); eval(expr);
    fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join("\n") + "\n");
  ' "$TMP/p/guide-work/code-review.jsonl" "$1"
}
# The id of the newest listing in a listings file of the copy.
last_listing() { node -e 'const fs = require("fs"); console.log(Object.keys(JSON.parse(fs.readFileSync(process.argv[1], "utf8"))).pop())' "$TMP/p/guide-work/$1"; }
# A copy of the example with one change; plain `check` must pass and `check --final` must fail.
expect_review_fails() {
  local label="$1" change="$2"
  copy_example
  (cd "$TMP/p" && eval "$change")
  if (cd "$TMP/p" && node "$GUIDE" check > /dev/null 2>&1) && ! (cd "$TMP/p" && node "$GUIDE" check --final > "$TMP/out.txt" 2>&1); then
    pass "check --final rejects $label"
  else
    fail "check --final accepts $label, or plain check fails:"; cat "$TMP/out.txt"
  fi
}
expect_review_fails "a record that was not compared with the code" \
  'edit_review "rows = rows.filter((r) => r.record !== \"6.5.1\")"'
expect_review_fails "a record the code contradicts" \
  'node "$GUIDE" codecheck > /dev/null; edit_review "rows.push({ record: \"3.2.1\", language: \"typescript\", verdict: \"contradicted\", where: \"templates/client.ts\", note: \"falls back to the sandbox when the variable is unset\", listed: LISTED(), reviewer: \"r\", date: \"2026-12-24\" })" && node "$GUIDE" codecheck > /dev/null 2>&1 || true'
expect_review_fails "a comparison made before its code file changed" \
  'echo "// changed" >> src/guide/code/typescript/scripts/inspect.ts'
expect_review_fails "a recipe step that was not compared with the code" \
  'edit_review "rows = rows.filter((r) => !(r.recipe && r.step === 3))"'
expect_review_fails "a no_code verdict given before a code file was added" \
  'echo "// purpose: Shows prices to the user." > src/guide/code/typescript/templates/prices.ts'
expect_review_fails "a record that governs an operation of a recipe and was not compared" \
  'edit_record working-rules.jsonl 11.4.1 "r.scope = [\"createSubscription\"]" && node "$GUIDE" write > /dev/null && (node "$GUIDE" contradictions > /dev/null 2>&1 || true) && echo "{\"read\": true, \"listed\": \"$(last_listing contradictions-listed.json)\", \"reader\": \"r\", \"date\": \"2026-12-24\"}" >> guide-work/contradictions.jsonl && node "$GUIDE" contradictions > /dev/null'
expect_review_fails "a comparison that was never stamped" \
  'node "$GUIDE" codecheck > /dev/null; edit_review "rows.forEach((r) => { if (r.record === \"6.2.1\") { delete r.fingerprint; r.listed = LISTED(); } })"'

copy_example
(cd "$TMP/p" && node "$GUIDE" codecheck > /dev/null)
edit_review 'rows.forEach((r) => { if (r.record === "6.2.1") { delete r.fingerprint; r.listed = LISTED(); } })'
if (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -qF '1 line stamped.' "$TMP/out.txt" && (cd "$TMP/p" && node "$GUIDE" check --final > /dev/null 2>&1); then
  pass "codecheck stamps a new line, and check --final then accepts it"
else
  fail "codecheck does not stamp a new line:"; cat "$TMP/out.txt"
fi

# The reviewer compares inspect.ts, the author changes it, and only then runs codecheck: the line says nothing about
# the file as it is now. The same for a changed record, and for a line written before any codecheck listed the work.
late_line() {
  local label="$1" before="$2" change="$3"
  copy_example
  (cd "$TMP/p" && eval "$before")
  edit_review 'const old = rows.find((r) => r.where === "scripts/inspect.ts" && r.record); const { fingerprint, ...fresh } = old; rows.push({ ...fresh, listed: LISTED() })'
  (cd "$TMP/p" && eval "$change")
  if ! (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -qF '1 new line not counted' "$TMP/out.txt" && ! grep -q 'stamped\.' "$TMP/out.txt" && grep -q 'to compare again' "$TMP/out.txt" \
    && ! (cd "$TMP/p" && node "$GUIDE" codecheck > /dev/null 2>&1) && ! (cd "$TMP/p" && node "$GUIDE" check --final > /dev/null 2>&1); then
    pass "codecheck does not count $label"
  else
    fail "codecheck counts $label:"; cat "$TMP/out.txt"
  fi
}
late_line "a comparison whose file changed before the line was stamped" 'node "$GUIDE" codecheck > /dev/null' 'echo "// changed" >> src/guide/code/typescript/scripts/inspect.ts'

# The author changes the file and runs codecheck once more before adding the reviewer's line: the line still names
# the listing the reviewer worked from, so the later run cannot stand in for it.
copy_example
(cd "$TMP/p" && node "$GUIDE" codecheck > /dev/null && echo "// changed" >> src/guide/code/typescript/scripts/inspect.ts && node "$GUIDE" codecheck > /dev/null 2>&1) || true
edit_review 'const old = rows.find((r) => r.where === "scripts/inspect.ts" && r.record); const { fingerprint, ...fresh } = old; rows.push({ ...fresh, listed: LISTINGS()[0] })'
if ! (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -qF '1 new line not counted' "$TMP/out.txt" && ! grep -q 'stamped\.' "$TMP/out.txt"; then
  pass "codecheck does not count a comparison made before a change, also when codecheck ran again after the change"
else
  fail "a later codecheck run stood in for the listing the reviewer worked from:"; cat "$TMP/out.txt"
fi

copy_example
(cd "$TMP/p" && node "$GUIDE" codecheck > /dev/null)
edit_review 'const { fingerprint, ...fresh } = rows[1]; rows.push({ ...fresh, listed: "deadbeef" })'
if ! (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -qF 'names listing "deadbeef", which "codecheck" did not print' "$TMP/out.txt"; then
  pass "codecheck says so when a line names a listing it never printed"
else
  fail "codecheck gives the wrong message for an unknown listing:"; cat "$TMP/out.txt"
fi

copy_example
edit_review 'const { fingerprint, ...fresh } = rows[1]; rows.push(fresh)'
if ! (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -qF 'needs "listed"' "$TMP/out.txt"; then
  pass "codecheck refuses a new line that names no listing"
else
  fail "codecheck accepts a new line that names no listing:"; cat "$TMP/out.txt"
fi

copy_example
(cd "$TMP/p" && echo "// changed" >> src/guide/code/typescript/scripts/inspect.ts && node "$GUIDE" codecheck > /dev/null 2>&1) || true
edit_review 'const last = new Map(); for (const r of rows) if (r.where === "scripts/inspect.ts") last.set(r.record || r.recipe + r.step, r); for (const { fingerprint, ...fresh } of last.values()) rows.push({ ...fresh, listed: LISTED() })'
if (cd "$TMP/p" && node "$GUIDE" codecheck > "$TMP/out.txt" 2>&1) && grep -q 'stamped\.' "$TMP/out.txt"; then
  pass "codecheck counts a new comparison of a changed file, made after it was listed"
else
  fail "codecheck refuses a new comparison of a changed file:"; cat "$TMP/out.txt"
fi

expect_check_fails "a code review line that names a file that does not exist" \
  'edit_review "rows[1].where = \"templates/missing.ts\""'
expect_check_fails "a code review line with no note for no_code" \
  'edit_review "delete rows[0].note"'

# ─────────────────────────────────────────────
separator "the guide against itself"

copy_example
if (cd "$TMP/p" && node "$GUIDE" contradictions > "$TMP/out.txt" 2>&1) && grep -q '^OK: the guide was read against itself as it is now; 1 contradiction found, all resolved' "$TMP/out.txt"; then
  pass "contradictions accepts the example: read as it is now, every pair resolved"
else
  fail "contradictions fails on the example:"; cat "$TMP/out.txt"
fi
expect_review_fails "a guide that was never read against itself" \
  ': > guide-work/contradictions.jsonl'
expect_check_fails "a read that names no listing" \
  'echo "{\"read\": true, \"reader\": \"r\", \"date\": \"2026-12-24\"}" >> guide-work/contradictions.jsonl'
expect_review_fails "a contradiction that is still open" \
  'echo "{\"a\": \"6.2.1\", \"b\": \"rule:listCustomers.1\", \"what\": \"two page sizes\", \"resolved\": null, \"reader\": \"r\", \"date\": \"2026-12-24\"}" >> guide-work/contradictions.jsonl'
expect_review_fails "a record changed after the guide was last read against itself" \
  'edit_record lifecycle.jsonl 10.3.1 "r.statement = \"The status page lists the API and the dashboard, with a feed at /history.rss\"" && node "$GUIDE" write > /dev/null'

copy_example
edit_record lifecycle.jsonl 10.3.1 'r.statement = "The status page lists the API and the dashboard, with a feed at /history.rss"'
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
if ! (cd "$TMP/p" && node "$GUIDE" contradictions > "$TMP/out.txt" 2>&1) && grep -qF '1 record or recipe changed since the guide was last read against itself: 10.3.1' "$TMP/out.txt" \
  && echo "{\"read\": true, \"listed\": \"$(last_listing contradictions-listed.json)\", \"reader\": \"r\", \"date\": \"2026-12-24\"}" >> "$TMP/p/guide-work/contradictions.jsonl" && (cd "$TMP/p" && node "$GUIDE" contradictions > "$TMP/out.txt" 2>&1) && grep -qF '1 read recorded' "$TMP/out.txt"; then
  pass "contradictions names what changed since the last read, and a new read clears it"
else
  fail "contradictions does not follow a changed record:"; cat "$TMP/out.txt"
fi

# A record changes after the listing the reader worked from: the read does not cover the change.
copy_example
(cd "$TMP/p" && node "$GUIDE" contradictions > /dev/null)
ID="$(last_listing contradictions-listed.json)"
edit_record lifecycle.jsonl 10.3.1 'r.statement = "The status page lists the API and the dashboard, with a feed at /history.rss"'
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
echo "{\"read\": true, \"listed\": \"$ID\", \"reader\": \"r\", \"date\": \"2026-12-24\"}" >> "$TMP/p/guide-work/contradictions.jsonl"
if ! (cd "$TMP/p" && node "$GUIDE" contradictions > "$TMP/out.txt" 2>&1) && grep -qF '1 read recorded' "$TMP/out.txt" && grep -qF 'changed since the guide was last read against itself: 10.3.1' "$TMP/out.txt"; then
  pass "a read counts for the guide as it was listed, not as it is when the read is recorded"
else
  fail "contradictions does not follow a changed record:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
separator "blind runs"

if (cd "$EXAMPLE" && node "$GUIDE" blind > "$TMP/out.txt" 2>&1) && grep -q '^OK: every recipe has a passing blind run' "$TMP/out.txt" && (cd "$EXAMPLE" && node "$GUIDE" check --final > "$TMP/out.txt" 2>&1); then
  pass "the example has a passing blind run for its recipe and five questions, and check --final accepts it"
else
  fail "blind or check --final fails on the example:"; cat "$TMP/out.txt"
fi

# A copy of the example with one change, then `guide.mjs check --final`; it must fail, and plain `check` must pass.
expect_final_fails() {
  local label="$1" change="$2"
  copy_example
  (cd "$TMP/p" && eval "$change")
  if (cd "$TMP/p" && node "$GUIDE" check > /dev/null 2>&1) && ! (cd "$TMP/p" && node "$GUIDE" check --final > "$TMP/out.txt" 2>&1); then
    pass "check --final rejects $label"
  else
    fail "check --final accepts $label, or plain check fails:"; cat "$TMP/out.txt"
  fi
}
# Change the copy's blind runs: a JavaScript expression on `runs`, the parsed lines.
edit_blind() {
  node -e '
    const fs = require("fs"); const [file, expr] = process.argv.slice(1);
    let runs = fs.readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)); eval(expr);
    fs.writeFileSync(file, runs.map((r) => JSON.stringify(r)).join("\n") + "\n");
  ' "$TMP/p/guide-work/blind-tests.jsonl" "$1"
}

expect_final_fails "a recipe with no blind run" \
  'edit_blind "runs = runs.filter((r) => r.kind !== \"recipe\")"'
expect_final_fails "a recipe whose newest blind run failed" \
  'edit_blind "runs.push({ ...runs[0], verdict: \"fail\", criteria: { ...runs[0].criteria, opened_recipe: false }, findings: [\"It never opened the recipe.\"] })"'
expect_final_fails "fewer passing questions than five parts" \
  'edit_blind "runs = runs.filter((r) => r.record !== \"6.2.1\")"'
expect_final_fails "a question whose record changed after it was asked" \
  'edit_record calls-responses.jsonl 6.2.1 "r.fields.max_page_size = 100" && node "$GUIDE" write > /dev/null'

copy_example
edit_recipe 'r.steps[0].check = "201 with the id of the new customer"'
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
if (cd "$TMP/p" && node "$GUIDE" blind > "$TMP/out.txt" 2>&1); then
  fail "a blind run still counts after its recipe changed"
elif grep -qF 'stale: the recipe or its code changed after the run' "$TMP/out.txt"; then
  pass "a blind run is stale once its recipe changes"
else
  fail "blind does not say the run is stale:"; cat "$TMP/out.txt"
fi

copy_example
edit_recipe 'r.sources.push({kind: "docs", path: "content/guides/subscriptions.md", line: null, quote: "wait for the `subscription.activated` webhook"}); r.evidence = "stated"'
(cd "$TMP/p" && node "$GUIDE" write > /dev/null)
if (cd "$TMP/p" && node "$GUIDE" blind > "$TMP/out.txt" 2>&1); then
  pass "a blind run stays current when only the recipe's sources change"
else
  fail "a new source made the blind run stale:"; cat "$TMP/out.txt"
fi

copy_example
echo "// purpose: Builds the one SDK client the app uses, on the server only. Changed." > "$TMP/p/src/guide/code/typescript/templates/client.ts"
if (cd "$TMP/p" && node "$GUIDE" blind > "$TMP/out.txt" 2>&1); then
  fail "a blind run still counts after the recipe's code changed"
else
  pass "a blind run is stale once the recipe's code changes"
fi

expect_check_fails "a blind run marked pass with a criterion false" \
  'edit_blind "runs[0].criteria.flow_works = false"'
copy_example
node -e '
  const fs = require("fs"); const f = process.argv[1]; const lines = fs.readFileSync(f, "utf8").split("\n").filter(Boolean);
  const old = JSON.parse(lines[0]); delete old.criteria.flow_works; old.criteria.mock_calls_in_order = true; old.fingerprint = "000000000000";
  fs.writeFileSync(f, [JSON.stringify(old), ...lines].join("\n") + "\n");
' "$TMP/p/guide-work/blind-tests.jsonl"
if (cd "$TMP/p" && node "$GUIDE" check --final > "$TMP/out.txt" 2>&1); then
  pass "an older run judged by criteria since renamed stays in the file as history"
else
  fail "check refuses the history of an earlier version:"; cat "$TMP/out.txt"
fi

expect_check_fails "a blind run judged by the criteria of an older version" \
  'edit_blind "delete runs[0].criteria.flow_works; runs[0].criteria.mock_calls_in_order = true"'
expect_check_fails "a blind run whose transcript is missing" \
  'rm guide-work/blind-tests/questions.md'
expect_check_fails "a failed blind run with no findings" \
  'edit_blind "runs[0].verdict = \"fail\"; runs[0].criteria.opened_index = false"'

# ─────────────────────────────────────────────
separator "assemble"

make_plugin
if (cd "$EXAMPLE" && node "$GUIDE" assemble --plugin "$TMP/plugin" > "$TMP/out.txt" 2>&1) \
  && [ -f "$TMP/plugin/api-guide/index.md" ] && [ -f "$TMP/plugin/api-guide/recipes/01-start-a-subscription.md" ] && [ ! -e "$TMP/plugin/api-guide/code" ] \
  && [ -f "$TMP/plugin/skills/typescript/typescript-example-billing-guide/templates/client.ts" ] \
  && grep -qE '^name: "typescript-example-billing-guide"$' "$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md"; then
  pass "assemble adds api-guide/ and the guide skill of each language with code"
else
  fail "assemble does not build the plugin:"; cat "$TMP/out.txt"
fi

if grep -qF 'Write every call with the SDK this plugin bundles' "$TMP/plugin/api-guide/index.md" && grep -F '| API guide |' "$TMP/plugin/skills/example-billing-index/SKILL.md" | grep -qF "code in the answer uses this plugin's SDK"; then
  pass "the index and the index skill say that code uses the bundled SDK"
else
  fail "nothing an agent reads first says that code uses the bundled SDK"
fi
if grep -qF '| API guide |' "$TMP/plugin/skills/example-billing-index/SKILL.md" && grep -qF 'Integration, Business rules, API guide.' "$TMP/plugin/skills/example-billing-index/SKILL.md"; then
  pass "assemble adds the API guide row and names it in the index skill's description"
else
  fail "assemble does not change the index skill"
fi

copy_example
edit_record working-rules.jsonl 11.4.1 'r.fields = { ...(r.fields || {}), cases_table: { columns: ["Try", "It must"], rows: [["press save twice", "make one entry"]] } }'
cp -R "$TMP/plugin" "$TMP/plugin-cases"
if (cd "$TMP/p" && node "$GUIDE" write > "$TMP/out.txt" 2>&1 && node "$GUIDE" assemble --draft --plugin "$TMP/plugin-cases" >> "$TMP/out.txt" 2>&1) \
  && grep -qE 'The table is in `api-guide/working-rules[^`]*\.md`, at `11\.4\.1`' "$TMP/plugin-cases/skills/typescript/typescript-example-billing-guide/SKILL.md" \
  && ! grep -qF 'The table is in' "$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md"; then
  pass "the guide skill says where the table of a rule is, such as the cases to try"
else
  fail "the guide skill names a rule with a table and not where the table is:"; tail -5 "$TMP/out.txt"
fi

cp -R "$TMP/plugin" "$TMP/plugin-first"
(cd "$EXAMPLE" && node "$GUIDE" assemble --plugin "$TMP/plugin" > /dev/null 2>&1)
if diff -r "$TMP/plugin-first" "$TMP/plugin" > /dev/null; then
  pass "assemble run twice gives the same plugin"
else
  fail "assemble run twice changes the plugin"
fi

# The recipe table names the recipes by path, so the index has to be asked for there, before the first recipe.
S="$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md"
if [ "$(grep -nF 'Read `api-guide/index.md` first, then the recipe' "$S" | cut -d: -f1)" -lt "$(grep -nF 'api-guide/recipes/' "$S" | head -1 | cut -d: -f1)" ]; then
  pass "the guide skill asks for the index before it names a recipe"
else
  fail "the guide skill names a recipe before it asks for the index"
fi

if grep -qF 'These rules win over anything above' "$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md" && grep -qF '`scripts/inspect.ts`' "$TMP/plugin/skills/typescript/typescript-example-billing-guide/SKILL.md"; then
  pass "the guide skill lists its files with their purpose, and ends with the rules"
else
  fail "the guide skill misses its file table or its rules"
fi

mkdir -p "$TMP/empty"
if (cd "$EXAMPLE" && node "$GUIDE" assemble --plugin "$TMP/empty" > /dev/null 2>&1); then
  fail "assemble accepts a folder that is no plugin"
else
  pass "assemble refuses a folder with no skills/"
fi

make_plugin
rm -rf "$TMP/plugin/skills/typescript"
if (cd "$EXAMPLE" && node "$GUIDE" assemble --plugin "$TMP/plugin" > /dev/null 2>&1); then
  fail "assemble adds code for a language the plugin does not have"
else
  pass "assemble refuses code for a language the plugin does not have"
fi

# ─────────────────────────────────────────────
separator "reading YAML"

mkdir -p "$TMP/y/src/spec"
cat > "$TMP/y/src/spec/api.yaml" <<'EOF'
# a comment
openapi: "3.1.0"
info:
  title: 'Yaml: the "tricky" parts'   # a trailing comment
  version: 2024-01-01
  description: |
    Line one.

    Line three: with a colon.
servers:
- url: https://a.example.test/v2   # sequence at the key's indent
  description: >-
    Folded
    text.
x-base: &base
  responses:
    "200": { description: OK }
paths:
  ? /long/{id}
  : get:
      operationId: getLong
      <<: *base
      parameters:
        - { name: id, in: path, required: true, schema: { type: string } }
        - name: page_token
          in: query
          schema:
            type: string
            enum: [NO, "yes", ~]
  /plain:
    post:
      operationId: makePlain
      description: A plain text
        that runs over two lines.
      tags: [One, 'Two, three']
      responses:
        '201':
          description: Created
EOF
if (cd "$TMP/y" && node "$GUIDE" facts > "$TMP/out.txt" 2>&1) \
  && grep -qF 'Title: Yaml: the "tricky" parts. `info.version`: 2024-01-01.' "$TMP/y/guide-work/spec-facts.md" \
  && grep -qF '`https://a.example.test/v2`: Folded text.' "$TMP/y/guide-work/spec-facts.md" \
  && grep -qF '| `getLong` | `GET /long/{id}` |' "$TMP/y/guide-work/spec-facts.md" \
  && grep -qF '`page_token` (1)' "$TMP/y/guide-work/spec-facts.md" \
  && grep -qF '`Two, three` (1)' "$TMP/y/guide-work/spec-facts.md" \
  && grep -qF 'Operations: 2 (1 GET, 1 POST)' "$TMP/y/guide-work/spec-facts.md"; then
  pass "facts reads block and folded text, flow collections, anchors, merge keys and explicit keys"
else
  fail "facts misreads the YAML sample:"; cat "$TMP/out.txt"; cat "$TMP/y/guide-work/spec-facts.md" 2> /dev/null || true
fi

mkdir -p "$TMP/bad/src/spec" && printf 'openapi: 3.0.0\npaths:\n  /a: [unclosed\n' > "$TMP/bad/src/spec/api.yaml"
if (cd "$TMP/bad" && node "$GUIDE" facts > "$TMP/out.txt" 2>&1); then
  fail "facts accepts a YAML file it cannot read"
elif grep -qF 'convert it to OpenAPI JSON' "$TMP/out.txt"; then
  pass "facts names a YAML file it cannot read and says what to do"
else
  fail "facts fails on unreadable YAML without saying what to do:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
for project in "$@"; do
  separator "project: $project"
  if (cd "$project" && node "$GUIDE" check); then
    pass "$project: check passes"
  else
    fail "$project: check fails"
  fi
done

echo ""
echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
