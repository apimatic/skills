#!/usr/bin/env bash
# apimatic-business-rules skill regression checks
# Run from the repo root: bash skills/apimatic-business-rules/check.sh [<project root>...]
#
# With a project root (the directory that contains src/), it also checks that project's src/rules/ and records
# with `rules.mjs check`, which includes that codegen will add business-rules/ to the Context Plugin.

set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RULES="$SKILL_DIR/scripts/rules.mjs"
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
  ' "$TMP/p/rules-work/records/$1" "$2" "$3"
}

# A copy of the example project with one change, then `rules.mjs check` on it; the check must fail.
expect_check_fails() {
  local label="$1" change="$2"
  copy_example
  (cd "$TMP/p" && eval "$change")
  if (cd "$TMP/p" && node "$RULES" check > "$TMP/out.txt" 2>&1); then
    fail "check accepts $label"
  else
    pass "check rejects $label"
  fi
}

# ─────────────────────────────────────────────
separator "SKILL.md"

if grep -qE "^name: apimatic-business-rules$" "$SKILL_DIR/SKILL.md"; then
  pass "SKILL.md: name matches the folder"
else
  fail "SKILL.md: name is not apimatic-business-rules"
fi

# An unquoted ": " in the description makes the front matter invalid YAML, and the skill stops loading.
if grep -E "^description: " "$SKILL_DIR/SKILL.md" | cut -c14- | grep -qF ': '; then
  fail "SKILL.md: the description holds \": \", which breaks the front matter"
else
  pass "SKILL.md: the description is plain YAML"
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

if grep -rqE "src/rules/sources|sources/urls" "$SKILL_DIR/SKILL.md" "$SKILL_DIR/references"; then
  fail "the skill still keeps material in src/rules/, which codegen publishes"
else
  pass "nothing but the rule files and the business context goes in src/rules/"
fi

# ─────────────────────────────────────────────
separator "rules.mjs on the example project"

if node --check "$RULES" 2> /dev/null; then
  pass "rules.mjs parses"
else
  fail "rules.mjs does not parse"
fi

if (cd "$EXAMPLE" && node "$RULES" ops | grep -qF '## `POST /plans/{plan_id}/prices` (`createPlanPrice`)'); then
  pass "ops lists the example's operations with their headings"
else
  fail "ops does not list the example's operations"
fi

mkdir -p "$TMP/new/src" && cp -R "$EXAMPLE/src/spec" "$TMP/new/src/"
if (cd "$TMP/new" && node "$RULES" ops | grep -qF '(`createSubscription`)'); then
  pass "ops works on a project with no src/rules/ yet"
else
  fail "ops needs src/rules/ to exist"
fi

if (cd "$EXAMPLE" && node "$RULES" spec subscriptions | grep -qE '`cancelSubscription`\)   \(src/spec/openapi\.yaml:[0-9]+\)'); then
  pass "spec points at each operation of a YAML definition"
else
  fail "spec does not point at the operations of a YAML definition"
fi

if (cd "$EXAMPLE" && node "$RULES" quotes > "$TMP/out.txt" 2>&1); then
  pass "quotes finds every quote of the example"
else
  fail "quotes fails on the example:"; cat "$TMP/out.txt"
fi

if (cd "$EXAMPLE" && node "$RULES" check > "$TMP/out.txt" 2>&1) && grep -qF 'codegen: business-rules/ will be added' "$TMP/out.txt"; then
  pass "check passes on the example, and codegen will add business-rules/"
else
  fail "check fails on the example:"; cat "$TMP/out.txt"
fi

copy_example
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if diff -r <(cd "$EXAMPLE/src/rules" && find . -type f | sort | xargs cat | tr -d '\r') <(cd "$TMP/p/src/rules" && find . -type f | sort | xargs cat | tr -d '\r') > /dev/null; then
  pass "write rebuilds the example's src/rules/ unchanged"
else
  fail "write makes a different src/rules/ than the example's"
fi

copy_example
for f in "$TMP"/p/rules-work/records/*.jsonl; do
  node -e 'const fs=require("fs"); const f=process.argv[1]; fs.writeFileSync(f, fs.readFileSync(f,"utf8").split("\n").map(l => l.trim() ? JSON.stringify((({id, ...r}) => r)(JSON.parse(l))) : l).join("\n"))' "$f"
done
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if diff <(cat "$EXAMPLE"/rules-work/records/*.jsonl | tr -d '\r') <(cat "$TMP"/p/rules-work/records/*.jsonl | tr -d '\r') > /dev/null; then
  pass "write gives records without ids the example's ids"
else
  fail "write numbers the example's records differently"
fi

copy_example
head -1 "$EXAMPLE/rules-work/records/subscriptions-and-plans.jsonl" | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")); delete r.id; r.condition="A second rule"; console.log(JSON.stringify(r))' >> "$TMP/p/rules-work/records/subscriptions-and-plans.jsonl"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if grep -qF '"id":"createSubscription.5"' "$TMP/p/rules-work/records/subscriptions-and-plans.jsonl"; then
  pass "a new record takes the next free id"
else
  fail "a new record does not take the next free id"
fi

# ─────────────────────────────────────────────
separator "a JSON definition"

mkdir -p "$TMP/json/src/spec" "$TMP/json/rules-work/records"
cat > "$TMP/json/src/spec/api.json" <<'EOF'
{"swagger": "2.0", "info": {"title": "Json Example", "version": "1"},
 "paths": {"/orders": {"post": {"operationId": "CreateOrder", "tags": ["Orders"],
   "description": "Creates an order.\r\nAn order **must** have at least one line; an empty one is refused with 400.",
   "parameters": [{"name": "body", "in": "body", "schema": {"$ref": "#/definitions/Order"}}],
   "responses": {"200": {"description": "OK"}}}}},
 "definitions": {"Order": {"type": "object", "properties": {"Currency": {"type": "string", "description": "Defaults to the store's currency."}}}}}
EOF
if (cd "$TMP/json" && node "$RULES" spec Orders | grep -qF "Defaults to the store's currency."); then
  pass "spec prints the schemas an operation uses, with their descriptions"
else
  fail "spec does not print the schemas an operation uses"
fi

cat > "$TMP/json/rules-work/records/orders.jsonl" <<'EOF'
{"operations": ["CreateOrder"], "on": "-", "does": "errors", "loudness": "loud", "condition": "The order has no lines", "provider_outcome": {"status": 400, "error": null, "effect": null}, "app_must": "Send at least one line.", "sources": [{"kind": "spec", "path": "spec/api.json", "line": null, "quote": "An order must have at least one line; an empty one is refused with 400."}], "conflict": null}
EOF
if (cd "$TMP/json" && node "$RULES" quotes > "$TMP/out.txt" 2>&1); then
  pass "quotes finds a quote in a JSON definition's decoded text"
else
  fail "quotes misses a quote in a JSON definition:"; cat "$TMP/out.txt"
fi

sed -i.bak 's/must have at least one line/must have at least two lines/' "$TMP/json/rules-work/records/orders.jsonl" && rm "$TMP/json/rules-work/records/orders.jsonl.bak"
if (cd "$TMP/json" && node "$RULES" quotes > "$TMP/out.txt" 2>&1); then
  fail "quotes accepts a quote that is not in the JSON definition"
else
  pass "quotes rejects a quote that is not in the JSON definition"
fi

node -e 'const fs=require("fs"), f=process.argv[1], d=JSON.parse(fs.readFileSync(f,"utf8")); d.definitions.Order.description="x".repeat(5000); fs.writeFileSync(f, JSON.stringify(Object.fromEntries(Object.entries(d).sort())))' "$TMP/json/src/spec/api.json"
if (cd "$TMP/json" && node "$RULES" ops > /dev/null 2>&1); then
  pass "ops reads a JSON definition whose keys are sorted"
else
  fail "ops does not read a JSON definition whose keys are sorted"
fi

sed -i.bak 's/"CreateOrder"/"create order"/' "$TMP/json/src/spec/api.json" && rm "$TMP/json/src/spec/api.json.bak"
if (cd "$TMP/json" && node "$RULES" ops > "$TMP/out.txt" 2>&1) || ! grep -qF '`create order`' "$TMP/out.txt"; then
  fail "ops runs with an operationId that rule ids cannot hold"
else
  pass "ops stops on an operationId that rule ids cannot hold"
fi

copy_example
sed -i.bak 's/operationId: cancelSubscription/operationId: createSubscription/' "$TMP/p/src/spec/openapi.yaml" && sed -i.bak 's/"cancelSubscription"/"createSubscription"/' "$TMP"/p/rules-work/records/*.jsonl && rm "$TMP"/p/src/spec/*.bak "$TMP"/p/rules-work/records/*.bak
if (cd "$TMP/p" && node "$RULES" write > /dev/null 2>&1 && node "$RULES" check > /dev/null 2>&1); then
  pass "write and check accept two operations in one area that share an operationId"
else
  fail "check fails on two operations in one area that share an operationId"
fi

mkdir -p "$TMP/crlf/src/spec" "$TMP/crlf/rules-work/records"
cat > "$TMP/crlf/src/spec/api.yaml" <<'EOF'
openapi: 3.0.3
info: {title: Crlf Example, version: '1'}
paths:
  /orders:
    post:
      operationId: createOrder
      description: "Creates an order.\r\nAn empty order is refused with 400.\tIt is never stored. A draft order\
        \ expires after a day."
      responses:
        '200': {description: OK}
EOF
cat > "$TMP/crlf/rules-work/records/orders.jsonl" <<'EOF'
{"operations": ["createOrder"], "on": "-", "does": "errors", "loudness": "loud", "condition": "The order is empty", "provider_outcome": {"status": 400, "error": null, "effect": null}, "app_must": "Send at least one line.", "sources": [{"kind": "spec", "path": "spec/api.yaml", "line": null, "quote": "Creates an order. An empty order is refused with 400. It is never stored. A draft order expires after a day."}], "conflict": null}
EOF
if (cd "$TMP/crlf" && node "$RULES" quotes > "$TMP/out.txt" 2>&1); then
  pass "quotes reads the escapes and line continuations of a double-quoted YAML string"
else
  fail "quotes misses a quote across \\r\\n or \\t in a double-quoted YAML string:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
separator "merge, sample and review"

copy_example
head -1 "$EXAMPLE/rules-work/records/subscriptions-and-plans.jsonl" | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")); delete r.id; console.log(JSON.stringify(r))' >> "$TMP/p/rules-work/records/general.jsonl"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if (cd "$TMP/p" && node "$RULES" merge | grep -qF 'createSubscription.1 ~ createSubscription.5 (the same quote)'); then
  pass "merge lists two groups' records of one rule"
else
  fail "merge does not list two groups' records of one rule"
fi
(cd "$TMP/p" && node "$RULES" merge createSubscription.1 createSubscription.5 > /dev/null && node "$RULES" write > /dev/null)
if grep -qF '"removed":"merged into createSubscription.1"' "$TMP/p/rules-work/records/general.jsonl" && (cd "$TMP/p" && node "$RULES" check > /dev/null 2>&1); then
  pass "merge keeps one record and marks the other removed"
else
  fail "merge did not keep one record and mark the other removed"
fi

copy_example
head -1 "$EXAMPLE/rules-work/records/general.jsonl" | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8")); delete r.id; r.operations=["createSubscription"]; console.log(JSON.stringify(r))' >> "$TMP/p/rules-work/records/subscriptions-and-plans.jsonl"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if (cd "$TMP/p" && node "$RULES" merge createSubscription.5 every-request.1 > /dev/null 2>&1); then
  fail "merge drops a rule for every request into an operation's rule"
else
  pass "merge keeps a rule for every request rather than an operation's copy"
fi
(cd "$TMP/p" && node "$RULES" merge every-request.1 createSubscription.5 > /dev/null && node "$RULES" write > /dev/null)
if grep -qF '"id":"every-request.1","operations":["every-request"]' "$TMP/p/rules-work/records/general.jsonl" \
  && grep -qF '"removed":"merged into every-request.1"' "$TMP/p/rules-work/records/subscriptions-and-plans.jsonl" \
  && (cd "$TMP/p" && node "$RULES" check > /dev/null 2>&1); then
  pass "a rule for every request absorbs an operation's copy and stays filed alone"
else
  fail "a rule for every request did not absorb an operation's copy"
fi

copy_example
(cd "$TMP/p" && node "$RULES" sample --percent 100 --seed 7 > /dev/null)
if [ "$(grep -c . "$TMP/p/rules-work/sample.jsonl")" = "7" ]; then
  pass "sample picks the share it is asked for"
else
  fail "sample picks the wrong number of records"
fi
cat > "$TMP/p/rules-work/review.jsonl" <<'EOF'
{"id": "createSubscription.1", "verdict": "confirmed", "reason": "The definition states it.", "corrected": null}
{"id": "createSubscription.3", "verdict": "corrected", "reason": "Test.", "corrected": {"app_must": "Send currency for any other currency."}}
{"id": "createSubscription.4", "verdict": "rejected", "reason": "Test.", "corrected": null}
EOF
(cd "$TMP/p" && node "$RULES" review > /dev/null && node "$RULES" write > /dev/null)
if grep -qF 'Send currency for any other currency.' "$TMP/p/src/rules/operations/subscriptions.md" \
  && ! grep -qF 'createSubscription.4`' "$TMP/p/src/rules/operations/subscriptions.md" \
  && [ -f "$TMP/p/rules-work/review-1.jsonl" ] && (cd "$TMP/p" && node "$RULES" check > /dev/null 2>&1); then
  pass "review applies a correction and a rejection"
else
  fail "review did not apply a correction and a rejection"
fi

# ─────────────────────────────────────────────
separator "write and check reject broken projects"

copy_example
echo 'note' > "$TMP/p/src/rules/notes.txt"
if (cd "$TMP/p" && node "$RULES" write > /dev/null 2>&1); then
  fail "write runs with a file of the user's in src/rules/"
else
  pass "write refuses while src/rules/ holds a file it does not write"
fi

expect_check_fails "a file of the user's in src/rules/" "echo 'note' > src/rules/notes.txt"
expect_check_fails "a hand-edited rules.md" "echo 'extra' >> src/rules/rules.md"
expect_check_fails "a rule line in another format" "echo '- Coupons expire after 30 days.' >> src/rules/every-request.md"
expect_check_fails "a rule file that is not what the records make" "sed -i.bak 's#Create the plan#Make the plan#' src/rules/operations/plans.md && rm src/rules/operations/plans.md.bak"
expect_check_fails "a quote that is not in its source" "edit_record general.jsonl every-request.1 'r.sources[0].quote = \"Every request needs two API keys.\"'"
expect_check_fails "a source outside spec/ and content/" "mkdir -p src/notes && echo x > src/notes/a.md && edit_record general.jsonl every-request.1 'r.sources[0].path = \"notes/a.md\"'"
expect_check_fails "a record on an operation the definition does not have" "edit_record subscriptions-and-plans.jsonl createSubscription.3 'r.operations = [\"createInvoice\"]'"
expect_check_fails "an <on> value outside the list" "edit_record general.jsonl every-request.1 'r.on = \"security\"'"
expect_check_fails "a record that write has not numbered" "edit_record general.jsonl background.1 'delete r.id'"
expect_check_fails "no every-request.md, which codegen needs" "rm src/rules/every-request.md"
expect_check_fails "no operations file, which codegen needs" "rm src/rules/operations/*.md"

# ─────────────────────────────────────────────
separator "business context"

LEDGERLY="guides/moving-from-ledgerly.md"

if cmp -s "$EXAMPLE/src/content/$LEDGERLY" "$EXAMPLE/src/rules/business-context/$LEDGERLY" \
  && grep -qF "| \`business-context/$LEDGERLY\` | Moving plans" "$EXAMPLE/src/rules/rules.md"; then
  pass "the example copies its business context page as it is, and lists it in rules.md"
else
  fail "the example's business context page is not copied as it is, or not listed in rules.md"
fi

if grep -qF "\"path\":\"content/$LEDGERLY\"" "$EXAMPLE/rules-work/records/subscriptions-and-plans.jsonl" \
  && ! (cd "$EXAMPLE" && node "$RULES" quotes | grep -qF "no record cites content/$LEDGERLY"); then
  pass "the example records the rule its business context page states about an operation"
else
  fail "the example's business context page has no record, although it states a rule of createSubscription"
fi

# A business context page is copied whole, but its rule about an operation still needs a record: when none cites
# the page, quotes and check say so.
copy_example
edit_record subscriptions-and-plans.jsonl createSubscription.2 'r.sources = r.sources.filter((s) => s.path !== "content/guides/moving-from-ledgerly.md")'
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if (cd "$TMP/p" && node "$RULES" quotes | grep -qF "no record cites content/$LEDGERLY, a business context page") \
  && (cd "$TMP/p" && node "$RULES" check | grep -qF "no record cites content/$LEDGERLY, a business context page"); then
  pass "quotes and check warn about a business context page no record cites"
else
  fail "quotes or check is silent about a business context page no record cites"
fi

copy_example
printf '\n## Extra\n\nA line added later.\n' >> "$TMP/p/src/content/$LEDGERLY"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if cmp -s "$TMP/p/src/content/$LEDGERLY" "$TMP/p/src/rules/business-context/$LEDGERLY" && (cd "$TMP/p" && node "$RULES" check > /dev/null 2>&1); then
  pass "write copies a changed business context page again"
else
  fail "write does not copy a changed business context page again"
fi

copy_example
: > "$TMP/p/rules-work/business-context.jsonl"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if [ ! -e "$TMP/p/src/rules/business-context" ] && ! grep -qF 'business-context' "$TMP/p/src/rules/rules.md" && (cd "$TMP/p" && node "$RULES" check > /dev/null 2>&1); then
  pass "write removes business-context/ and its lines in rules.md when no page is listed"
else
  fail "write leaves business-context/ or its lines in rules.md when no page is listed"
fi

copy_example
printf 'See [billing](./billing.md) and [the overview](overview.md#top).\n' >> "$TMP/p/src/content/$LEDGERLY"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if (cd "$TMP/p" && node "$RULES" check > "$TMP/out.txt" 2>&1) && [ "$(grep -c "^warning: src/rules/business-context/$LEDGERLY links to" "$TMP/out.txt")" = "2" ]; then
  pass "check warns about a link to a page that is not business context"
else
  fail "check does not warn about a link to a page that is not business context"
fi

copy_example
printf 'See [the overview](/guides/overview), <Card href="/guides/billing">Billing</Card> and [the reference](/api/orders/createOrder).\n' >> "$TMP/p/src/content/$LEDGERLY"
(cd "$TMP/p" && node "$RULES" write > /dev/null)
if (cd "$TMP/p" && node "$RULES" check > "$TMP/out.txt" 2>&1) && [ "$(grep -c "^warning: src/rules/business-context/$LEDGERLY links to /guides/" "$TMP/out.txt")" = "2" ] \
  && ! grep -qF 'links to /api/' "$TMP/out.txt"; then
  pass "check warns about a site-path link or an href to a docs page that is not business context"
else
  fail "check does not warn about a site-path link or an href to a docs page that is not business context:"; cat "$TMP/out.txt"
fi

mkdir -p "$TMP/norw" && cp -R "$EXAMPLE/src" "$TMP/norw/"
if (cd "$TMP/norw" && node "$RULES" check > /dev/null 2>&1); then
  pass "check without rules-work/ takes the business context pages from rules.md"
else
  fail "check without rules-work/ fails on the business context pages"
fi

copy_example
echo '{"page": "content/guides/nowhere.md", "covers": "Nothing"}' >> "$TMP/p/rules-work/business-context.jsonl"
if (cd "$TMP/p" && node "$RULES" write > /dev/null 2>&1); then
  fail "write runs with a business context page that does not exist"
else
  pass "write refuses a business context page that does not exist"
fi

expect_check_fails "an edited business context copy" "echo 'extra' >> src/rules/business-context/$LEDGERLY"
expect_check_fails "a file in business-context/ that is not listed" "cp src/content/guides/overview.md src/rules/business-context/guides/"
expect_check_fails "a business context page that is not copied" "rm -r src/rules/business-context"
expect_check_fails "a business context page outside content/" "echo '{\"page\": \"spec/openapi.yaml\", \"covers\": \"The definition\"}' >> rules-work/business-context.jsonl"
expect_check_fails "a business context page listed twice" "head -1 rules-work/business-context.jsonl >> rules-work/business-context.jsonl"
expect_check_fails "a covers line holding |" "sed -i.bak 's/an older billing tool/an older | billing tool/' rules-work/business-context.jsonl && rm rules-work/business-context.jsonl.bak"

# ─────────────────────────────────────────────
separator "definitions merged by APIMATIC-META.json"

# A made-up project of three folders merged into one API, and what `apimatic api transform --format=apimatic` returns
# for it (each endpoint's Name, Group, HTTPMethod and Route, in its order), so these checks need no network:
# - alpha and gamma both have GET /status, on different servers: the merge keeps both and names gamma's getStatus1
#   (with ConflictStrategy KeepRight it renames alpha's instead);
# - alpha and beta have the same GET /ping on the same server: the merge folds beta's into alpha's;
# - getThing and listItems are each in two areas; GET /reports has no operationId, so the merge names it from its
#   summary; one path is long enough to be written as an explicit YAML key; the metadata removes the operations
#   tagged "unclassified".
MB="$TMP/merged-base"
mkdir -p "$MB/src/spec/alpha" "$MB/src/spec/beta" "$MB/src/spec/gamma" "$MB/rules-work/records"
cat > "$MB/src/spec/APIMATIC-META.json" <<'EOF'
{"MergeConfiguration": {"MergeApis": true, "MergedApiName": "Merged Example", "MergeOrderOfDirectories": ["alpha", "beta", "gamma"]},
 "RemoveEndpointsWithTags": ["unclassified"]}
EOF
cat > "$MB/src/spec/alpha/alpha.yaml" <<'EOF'
openapi: 3.0.3
info:
  title: Alpha API
  version: '1'
servers:
  - url: https://api.example.com
paths:
  /items:
    get:
      operationId: listItems
      tags: [Items]
      description: Lists items. Archived items are left out.
      responses:
        '200': {description: OK}
  /reports:
    get:
      tags: [Items]
      summary: List Reports
      description: Reports are kept for a year.
      responses:
        '200': {description: OK}
  /status:
    get:
      operationId: getStatus
      tags: [Health]
      description: The status of Alpha is cached for a minute.
      responses:
        '200': {description: OK}
  /ping:
    get:
      operationId: ping
      tags: [Health]
      description: Answers within a second.
      responses:
        '200': {description: OK}
  /things/{id}:
    get:
      operationId: getThing
      tags: [Things]
      description: A deleted thing is refused with 410.
      parameters:
        - {name: id, in: path, required: true, schema: {type: string}}
      responses:
        '200': {description: OK}
  ? /things/{id}/a-path-long-enough-that-a-yaml-writer-makes-it-an-explicit-key/confirm
  : post:
      operationId: confirmThing
      tags: [Things]
      description: A thing can be confirmed once; a second time is refused with 409.
      parameters:
        - {name: id, in: path, required: true, schema: {type: string}}
      responses:
        '200': {description: OK}
EOF
cat > "$MB/src/spec/beta/beta.yaml" <<'EOF'
openapi: 3.0.3
info:
  title: Beta API
  version: '1'
servers:
  - url: https://api.example.com
paths:
  /ping:
    get:
      operationId: ping
      tags: [Health]
      description: Answers within a second, from Beta.
      responses:
        '200': {description: OK}
  /items:
    get:
      operationId: listItems
      tags: [Stock]
      description: Lists the items in stock. An item out of stock is left out.
      responses:
        '200': {description: OK}
  /widgets/{id}:
    get:
      operationId: getThing
      tags: [Widgets]
      description: A widget is visible only to its owner.
      parameters:
        - {name: id, in: path, required: true, schema: {type: string}}
      responses:
        '200': {description: OK}
    delete:
      operationId: removeWidget
      tags: [unclassified]
      description: Removes a widget.
      parameters:
        - {name: id, in: path, required: true, schema: {type: string}}
      responses:
        '204': {description: Removed}
EOF
cat > "$MB/src/spec/gamma/gamma.yaml" <<'EOF'
openapi: 3.0.3
info:
  title: Gamma API
  version: '1'
servers:
  - url: https://gamma.example.com
paths:
  /status:
    get:
      operationId: getStatus
      tags: [Health]
      description: The status of Gamma is never cached.
      responses:
        '200': {description: OK}
EOF
cat > "$TMP/merged-default.json" <<'EOF'
{"Name":"Merged Example","Endpoints":[
 {"Name":"listItems","Group":"Items","HTTPMethod":"GET","Route":"/items"},
 {"Name":"List Reports","Group":"Items","HTTPMethod":"GET","Route":"/reports"},
 {"Name":"getStatus","Group":"Health","HTTPMethod":"GET","Route":"/status"},
 {"Name":"ping","Group":"Health","HTTPMethod":"GET","Route":"/ping"},
 {"Name":"getStatus1","Group":"Health","HTTPMethod":"GET","Route":"/status"},
 {"Name":"getThing","Group":"Things","HTTPMethod":"GET","Route":"/things/{id}"},
 {"Name":"confirmThing","Group":"Things","HTTPMethod":"POST","Route":"/things/{id}/a-path-long-enough-that-a-yaml-writer-makes-it-an-explicit-key/confirm"},
 {"Name":"listItems","Group":"Stock","HTTPMethod":"GET","Route":"/items"},
 {"Name":"getThing","Group":"Widgets","HTTPMethod":"GET","Route":"/widgets/{id}"}]}
EOF
sed 's/"getStatus","Group"/"KEEP","Group"/; s/"getStatus1","Group"/"getStatus","Group"/; s/"KEEP","Group"/"getStatus1","Group"/' "$TMP/merged-default.json" > "$TMP/merged-keepright.json"

M="$TMP/m"
copy_merged() { rm -rf "$M" && cp -R "$MB" "$M"; }
# `merged --from` a saved answer (default: the default settings'), then `ops` into $TMP/ops.txt.
merged_ops() { (cd "$M" && node "$RULES" merged --from "${1:-$TMP/merged-default.json}" > /dev/null && node "$RULES" ops > "$TMP/ops.txt" 2>&1); }
# The command fails in the copy at $M, and what it prints holds the text.
fails_saying() {
  local label="$1" text="$2"; shift 2
  if (cd "$M" && "$@" > "$TMP/out.txt" 2>&1); then
    fail "$label: it succeeded"
  elif grep -qF -- "$text" "$TMP/out.txt" && ! grep -qE '^\s+at ' "$TMP/out.txt"; then
    pass "$label"
  else
    fail "$label: it did not say \"$text\" (or printed a stack trace):"; cat "$TMP/out.txt"
  fi
}
in_ops() { grep -qF -- "$1" "$TMP/ops.txt"; }

copy_merged
fails_saying "ops asks for \`rules.mjs merged\` before it lists merged definitions" 'rules.mjs merged' node "$RULES" ops

if merged_ops && in_ops 'Merged Example: 9 operations in 5 areas (3 definitions merged by src/spec/APIMATIC-META.json)'; then
  pass "ops lists the merged API's operations, from every folder it merges"
else
  fail "ops does not list the merged API's operations:"; cat "$TMP/ops.txt"
fi

if in_ops '## `GET /status` (`getStatus`)   (alpha/)' && in_ops '## `GET /status` (`getStatus1`)   [name it getStatus1]   (gamma/)'; then
  pass "ops gives two operations on one route the merged API's names, and the folder of each"
else
  fail "ops does not give two operations on one route the merged API's names"
fi

if in_ops '[name it things.getThing]' && in_ops '[name it widgets.getThing]' && in_ops '[name it items.listItems]' && in_ops '[name it stock.listItems]'; then
  pass "ops names a name two areas share by its area, also on a route two areas share"
else
  fail "ops does not tell apart a name two areas share"
fi

if in_ops '## `GET /reports` (`List Reports`)   [name it list-reports]   (alpha/)'; then
  pass "ops keys a merged name that rule ids cannot hold by its slug"
else
  fail "ops does not key a merged name that rule ids cannot hold"
fi

if in_ops '(`confirmThing`)'; then
  pass "ops reads a path written as an explicit YAML key"
else
  fail "ops misses a path written as an explicit YAML key"
fi

if sed -n '/^Merged into an identical operation/,/^$/p' "$TMP/ops.txt" | grep -qF 'GET /ping (ping)   src/spec/beta/beta.yaml   [name it ping]'; then
  pass "ops lists an operation the merge folded, with the operation that took it"
else
  fail "ops does not list an operation the merge folded"
fi

if sed -n '/^Not in the merged API/,/^$/p' "$TMP/ops.txt" | grep -qF 'DELETE /widgets/{id} (removeWidget)' \
  && ! sed -n '/^Not in the merged API/,/^$/p' "$TMP/ops.txt" | grep -qF '/ping'; then
  pass "ops lists only the operations the merge removed as given no rules"
else
  fail "ops does not list the operations the merge removed, and only them"
fi

copy_merged
sed -i.bak 's/"MergedApiName": "Merged Example",/"MergedApiName": "Merged Example", "MergeSettings": {"ConflictStrategy": "KeepRight"},/' "$M/src/spec/APIMATIC-META.json" && rm "$M/src/spec/APIMATIC-META.json.bak"
if merged_ops "$TMP/merged-keepright.json" && in_ops '## `GET /status` (`getStatus1`)   [name it getStatus1]   (alpha/)' && in_ops '## `GET /status` (`getStatus`)   (gamma/)'; then
  pass "ops pairs operations on one route by their order when the merge renames the first one"
else
  fail "ops pairs operations on one route by name when the merge renames the first one:"; cat "$TMP/ops.txt"
fi

copy_merged && merged_ops
if [ "$(cd "$M" && node "$RULES" spec info | grep -c 'The API as a whole')" = 3 ] \
  && (cd "$M" && node "$RULES" spec info | grep -qF "holds only for the operations of this definition: file a rule from it under each of them, and as a rule for every request only when every definition states it. They are: \`getStatus1\`.") \
  && (cd "$M" && node "$RULES" spec Health | grep -qF '(`getStatus1`)   [name it getStatus1]   (src/spec/gamma/gamma.yaml:'); then
  pass "spec reads every merged definition with its own operations, and points at each operation in its own file"
else
  fail "spec does not read every merged definition"
fi

record() { # <operation key> <source path under src/> <quote>: one record
  node -e 'const [k, p, q] = process.argv.slice(1); console.log(JSON.stringify({operations: [k], on: "other", does: "values", loudness: "silent", condition: `What ${k} says`, provider_outcome: {status: null, error: null, effect: null}, app_must: "Follow it.", sources: [{kind: "spec", path: p, line: null, quote: q}], conflict: null}))' "$1" "$2" "$3"
}
{
  record getStatus spec/alpha/alpha.yaml 'The status of Alpha is cached for a minute.'
  record getStatus1 spec/gamma/gamma.yaml 'The status of Gamma is never cached.'
  record items.listItems spec/alpha/alpha.yaml 'Archived items are left out.'
  record stock.listItems spec/beta/beta.yaml 'An item out of stock is left out.'
  record widgets.getThing spec/beta/beta.yaml 'A widget is visible only to its owner.'
  record list-reports spec/alpha/alpha.yaml 'Reports are kept for a year.'
  record confirmThing spec/alpha/alpha.yaml 'A thing can be confirmed once; a second time is refused with 409.'
  record ping spec/beta/beta.yaml 'Answers within a second, from Beta.'
} > "$M/rules-work/records/all.jsonl"
if (cd "$M" && node "$RULES" quotes > "$TMP/quotes.txt" && node "$RULES" write > /dev/null && node "$RULES" check > "$TMP/out.txt" 2>&1) \
  && ! grep -q '^warning: rules-work/records' "$TMP/quotes.txt" \
  && [ "$(grep -c '^## `GET /status`' "$M/src/rules/operations/health.md")" = 2 ] \
  && grep -qF '## `GET /items` (`listItems`)' "$M/src/rules/operations/items.md" && grep -qF '## `GET /items` (`listItems`)' "$M/src/rules/operations/stock.md" \
  && grep -qF '"id":"stock.listItems.1"' "$M/rules-work/records/all.jsonl" && grep -qF '"id":"getStatus1.1"' "$M/rules-work/records/all.jsonl"; then
  pass "write and check file rules under each operation of a shared route, a shared name, a slug and a folded operation"
else
  fail "write or check fails on merged definitions:"; cat "$TMP/quotes.txt" "$TMP/out.txt"
fi
cp -R "$M" "$TMP/m-written"

sed -i.bak 's/(`getStatus1`)/(`getStatus2`)/' "$M/src/rules/operations/health.md" && rm "$M/src/rules/operations/health.md.bak"
fails_saying "check rejects a heading whose name is neither operation on its route" 'is `getStatus` or `getStatus1`' node "$RULES" check

rm -rf "$M" && cp -R "$TMP/m-written" "$M"
record getThing spec/beta/beta.yaml 'A widget is visible only to its owner.' >> "$M/rules-work/records/all.jsonl"
fails_saying "write refuses a name two areas share, and lists the names to use" '"things.getThing", "widgets.getThing"' node "$RULES" write

rm -rf "$M" && cp -R "$TMP/m-written" "$M"
record removeWidget spec/beta/beta.yaml 'Removes a widget.' >> "$M/rules-work/records/all.jsonl"
fails_saying "write refuses an operation the merge removed, and says so" 'is not in the merged API' node "$RULES" write

rm -rf "$M" && cp -R "$TMP/m-written" "$M"
record getStatus spec/gamma/gamma.yaml 'The status of Gamma is never cached.' >> "$M/rules-work/records/all.jsonl"
if (cd "$M" && node "$RULES" quotes 2>&1) | grep -qF 'but quotes only spec/gamma/gamma.yaml'; then
  pass "quotes warns about a record that quotes only another definition than its operation's"
else
  fail "quotes does not warn about a record that quotes only another definition than its operation's"
fi

copy_merged && merged_ops
touch "$M/src/spec/.DS_Store"
if (cd "$M" && node "$RULES" ops > /dev/null 2>&1); then
  pass "ops ignores a .DS_Store that appears in src/spec/"
else
  fail "ops takes a new .DS_Store for a change to src/spec/"
fi
echo "# edited" >> "$M/src/spec/beta/beta.yaml"
fails_saying "ops asks for \`rules.mjs merged\` again after src/spec/ changes" 'changed since' node "$RULES" ops

copy_merged && merged_ops
head -c 60 "$TMP/merged-default.json" > "$M/rules-work/merged/transformations/spec_APIMATIC.json"
fails_saying "ops asks for \`rules.mjs merged\` again when its answer is damaged" 'run `rules.mjs merged` again' node "$RULES" ops

copy_merged
echo '{"Name": "Not merged"}' > "$TMP/not-merged.json"
fails_saying "merged --from refuses a file with no Endpoints" 'no Endpoints' node "$RULES" merged --from "$TMP/not-merged.json"
fails_saying "merged --from needs a file" '--from takes a value' node "$RULES" merged --from

copy_merged
sed -i.bak 's/"gamma"\]/"delta"]/' "$M/src/spec/APIMATIC-META.json" && rm "$M/src/spec/APIMATIC-META.json.bak"
fails_saying "merged names a folder the metadata file merges that is missing" '"delta"' node "$RULES" merged --from "$TMP/merged-default.json"

copy_merged
sed -i.bak 's/, "MergeOrderOfDirectories": \["alpha", "beta", "gamma"\]//' "$M/src/spec/APIMATIC-META.json" && rm "$M/src/spec/APIMATIC-META.json.bak"
mkdir "$M/src/spec/gamma/v1" && mv "$M/src/spec/gamma/gamma.yaml" "$M/src/spec/gamma/v1/"
if merged_ops && in_ops '9 operations in 5 areas (3 definitions merged' && (cd "$M" && node "$RULES" spec Health | grep -qF 'src/spec/gamma/v1/gamma.yaml:'); then
  pass "merged takes every folder when the metadata names none, and a folder's definition from a folder inside it"
else
  fail "merged misses a folder, or a definition in a folder inside one:"; cat "$TMP/ops.txt"
fi

copy_merged
cp "$MB/src/spec/beta/beta.yaml" "$M/src/spec/extra.yaml"
if merged_ops && in_ops 'warning: src/spec/extra.yaml is left out'; then
  pass "ops warns that a definition at the top of src/spec/ is left out of a merge"
else
  fail "ops does not warn about a definition at the top of src/spec/ that a merge leaves out"
fi

copy_merged
sed -i.bak 's/"MergeApis": true/"MergeApis": false/' "$M/src/spec/APIMATIC-META.json" && rm "$M/src/spec/APIMATIC-META.json.bak"
if (cd "$M" && node "$RULES" ops > "$TMP/out.txt" 2>&1) && head -1 "$TMP/out.txt" | grep -qF 'Alpha API: 6 operations'; then
  pass "with no merge and nothing at the top of src/spec/, ops reads the first definition in its folders"
else
  fail "with no merge and nothing at the top of src/spec/, ops does not read the first definition in its folders:"; cat "$TMP/out.txt"
fi

copy_merged
mv "$M/src/spec/APIMATIC-META.json" "$M/src/spec/old-APIMATIC-META.json"
if (cd "$M" && node "$RULES" ops > "$TMP/out.txt" 2>&1) && head -1 "$TMP/out.txt" | grep -qF 'Alpha API'; then
  pass "a metadata file whose name does not start with APIMATIC-META merges nothing, as on the platform"
else
  fail "a metadata file whose name does not start with APIMATIC-META is read"
fi

rm -rf "$TMP/top" && mkdir -p "$TMP/top/src/spec" && cp "$MB/src/spec/alpha/alpha.yaml" "$MB/src/spec/beta/beta.yaml" "$TMP/top/src/spec/"
if (cd "$TMP/top" && node "$RULES" ops > "$TMP/out.txt" 2>&1) && head -1 "$TMP/out.txt" | grep -qF 'Alpha API: 6 operations' \
  && grep -qF 'warning: src/spec/beta.yaml is left out' "$TMP/out.txt"; then
  pass "ops reads the first definition at the top of src/spec/, by name, and warns that the others are left out"
else
  fail "ops does not read two definitions at the top of src/spec/ as SDK generation does:"; cat "$TMP/out.txt"
fi

# `merged` itself, with a stand-in for the APIMatic CLI first on PATH: it checks the zip it is sent, then answers.
FB="$TMP/fakebin"
mkdir -p "$FB"
cat > "$FB/fake.cjs" <<'EOF'
const fs = require('fs'), path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? '').slice(k.length + 3);
if (cfg.mode === 'fail') { console.log('Error: you are not logged in.'); process.exit(1); }
const zip = fs.readFileSync(arg('file')).toString('latin1');
const missing = cfg.expect.filter((n) => !zip.includes(n));
if (!zip.startsWith('PK\x03\x04') || missing.length || zip.includes('.DS_Store')) { console.log(`bad zip: missing ${missing}`); process.exit(3); }
fs.mkdirSync(path.join(arg('destination'), 'transformations'), { recursive: true });
fs.copyFileSync(cfg.merged, path.join(arg('destination'), 'transformations', 'spec_APIMATIC.json'));
console.log('Succeeded');
EOF
printf '#!/usr/bin/env bash\nexec node "$(dirname "$0")/fake.cjs" "$@"\n' > "$FB/apimatic" && chmod +x "$FB/apimatic"
printf '@node "%%~dp0fake.cjs" %%*\r\n' > "$FB/apimatic.cmd"
fake_cli() {
  node -e 'require("fs").writeFileSync(process.argv[1], JSON.stringify({mode: process.argv[2], merged: process.argv[3], expect: process.argv.slice(4)}))' \
    "$FB/config.json" "$1" "$TMP/merged-default.json" APIMATIC-META.json alpha/alpha.yaml beta/beta.yaml gamma/gamma.yaml
}

copy_merged && fake_cli ok && touch "$M/src/spec/.DS_Store"
if (cd "$M" && PATH="$FB:$PATH" node "$RULES" merged > "$TMP/out.txt" 2>&1) && (cd "$M" && node "$RULES" ops > /dev/null 2>&1); then
  pass "merged sends the CLI a zip of src/spec/ and keeps its answer"
else
  fail "merged does not get the merged API from the CLI:"; cat "$TMP/out.txt"
fi

fake_cli fail
if (cd "$M" && PATH="$FB:$PATH" node "$RULES" merged > "$TMP/out.txt" 2>&1); then
  fail "merged succeeds when the CLI fails"
elif grep -qF 'not logged in' "$TMP/out.txt" && (cd "$M" && node "$RULES" ops > /dev/null 2>&1); then
  pass "merged reports what a failing CLI said, and keeps the merged API it had"
else
  fail "merged does not report a failing CLI, or loses the merged API it had:"; cat "$TMP/out.txt"
fi

# ─────────────────────────────────────────────
for project in "$@"; do
  separator "the project at $project"
  if node "$RULES" check --input "$project" > "$TMP/out.txt" 2>&1; then
    pass "check passes: $(grep -E '^[0-9]+ rules? in' "$TMP/out.txt")"
  else
    fail "check fails:"; grep -vE '^warning: ' "$TMP/out.txt" | head -40
  fi
  if grep -qF 'codegen: business-rules/ will be added' "$TMP/out.txt"; then
    pass "codegen will add business-rules/ to the Context Plugin"
  else
    fail "codegen will not add business-rules/ to the Context Plugin"
  fi
done

# ─────────────────────────────────────────────
echo ""
echo "════════════════════════════════════"
echo "  Results: $PASS passed, $FAIL failed"
echo "════════════════════════════════════"
echo ""

if [ "$FAIL" -gt 0 ]; then
  echo "REGRESSION DETECTED — $FAIL check(s) failed. Review output above."
  exit 1
else
  echo "All checks passed."
  exit 0
fi
