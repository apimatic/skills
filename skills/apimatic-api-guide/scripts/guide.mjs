#!/usr/bin/env node
// The API guide of an APIMatic Context Plugin: what an app needs to know about an API beyond its contracts and
// its per-operation business rules (credentials and environments, paging, errors and limits, webhooks, recipes,
// testing, going live, operating), kept as records that each name their source.
//
//   node guide.mjs items                 the items, their home file and when each applies
//   node guide.mjs facts                 what the API definition states: guide-work/spec-facts.md
//   node guide.mjs quotes [--check]      check every quote and every piece of evidence the records name, and
//                                        correct the line a spec or docs quote is on (--check changes no file)
//   node guide.mjs sample [--percent N] [<records file>...]   pick records for the second pass: guide-work/sample.jsonl;
//                                        a named records file is taken whole
//   node guide.mjs sample <record id>... take these records only, for a second pass of what a run changed
//   node guide.mjs change <file>...      apply files of changes to existing records: set fields, remove, or move to another item
//   node guide.mjs write                 give new records their ids and write src/guide/
//   node guide.mjs review                apply guide-work/review.jsonl to the records
//   node guide.mjs check [--draft] [--final] [--plugin <dir>]   check the records, src/guide/ and the code folders;
//                                        --final also requires the code review, the read for
//                                        contradictions and the blind runs
//   node guide.mjs assemble --plugin <dir>            add src/guide/ to a generated Context Plugin
//   node guide.mjs codecheck             stamp guide-work/code-review.jsonl, list the records still to compare with the code, and
//                                        note in code-review-listed.json what the records and files said at that moment
//   node guide.mjs contradictions        what changed since the guide was last read against itself; stamp a new read
//   node guide.mjs blind [<record id>...]             which blind runs are still needed, with their fingerprints
//
// Every command takes --input <project root>, the directory that contains src/ (default: the current directory).
// Working files are in <project root>/guide-work/, outside src/, so nothing there is uploaded or published.
// Everything under src/guide/ is published in the plugin. No dependencies; Node.js 24 or later.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

// ---------- the items ----------

// id, name, home file under src/guide/, when it applies, and what already carries it (records are then optional).
const ITEMS = [
  ['1.4', 'Pricing, terms and region', 'decide.md', 'the API is a commercial product'],
  ['2.1', 'Domain model', 'domain.md', 'always'],
  ['2.2', "Shape of the user's own data", 'domain.md', 'what the API returns depends on how the account is set up'],
  ['2.3', 'Surface map', 'decide.md', 'the provider has more than one API, client library or generation'],
  ['3.1', 'Which credential, and where to get it', 'access.md', 'any operation requires authentication'],
  ['3.2', 'Environments', 'access.md', 'always'],
  ['3.3', 'Least-privilege scopes', 'access.md', 'the API has scopes, roles, restricted keys or permissions per key'],
  ['3.4', 'Public and secret credentials', 'access.md', 'any operation requires authentication'],
  ['3.6', 'Collect secrets from the user safely', 'access.md', 'the API has at least one secret'],
  ['5.1', 'Build a correct request', 'calls.md', 'always', 'the SDK map and business-rules/'],
  ['5.3', 'Pin the API version', 'calls.md', 'the API has versions of its own, apart from the SDK version'],
  ['5.4', 'Check generated code before running it', 'testing.md', 'always'],
  ['5.5', 'Base URL, gateway and auth header', 'calls.md', 'always'],
  ['6.1', 'Parse the response shape', 'responses.md', 'always'],
  ['6.2', 'Page through lists', 'responses.md', 'any operation returns a list'],
  ['6.3', 'Recover from errors', 'responses.md', 'always'],
  ['6.4', 'Respect rate limits and retry', 'responses.md', 'always'],
  ['6.5', 'Make writes safe to repeat', 'reliability.md', 'the API has any write'],
  ['6.6', 'Decide what to cache and how fresh it must be', 'reliability.md', 'the app reads the same data more than once per user action, calls are limited or billed, or an open page follows changes'],
  ['6.7', 'Avoid race conditions', 'reliability.md', 'two callers can change one resource, a user can change one field twice in a row, events can arrive out of order, or the app runs more than one instance'],
  ['7.1', 'Sequence several calls', 'recipes/', 'any goal takes more than one call'],
  ['7.2', 'Receive and verify webhooks', 'events.md', 'the API sends webhooks'],
  ['7.3', 'Event types, ordering and retries', 'events.md', 'the API sends webhooks or event streams'],
  ['7.4', 'Wire provider UI', 'frontend.md', 'the provider ships something the end user sees'],
  ['7.5', 'Create configuration objects', 'data.md', 'objects must exist at the provider before the main flow works'],
  ['7.6', 'Store locally or read from the provider', 'data.md', "the app keeps anything about the provider's entities"],
  ['7.7', 'Gate features by plan or role', 'data.md', 'data from this API decides what a user may do'],
  ['7.8', 'Reuse working code', 'working-rules.md', 'always', 'the code folder of each language'],
  ['7.9', 'Go beyond the first use case', 'decide.md', 'always'],
  ['8.1', 'Use valid test data', 'testing.md', 'the API has a sandbox or a test mode, or a workspace made for testing takes its place'],
  ['8.2', 'Trigger events on demand', 'testing.md', 'item 7.2 applies'],
  ['8.3', 'Write automated tests', 'testing.md', 'always'],
  ['8.4', 'Try a real call', 'testing.md', 'a sandbox, a trial account or a workspace made for testing exists'],
  ['9.1', 'Switch to live keys safely', 'go-live.md', 'the API has more than one environment, a test workspace takes the place of one, or there is an approval step'],
  ['9.2', 'Production variables and domains', 'go-live.md', 'always'],
  ['9.3', 'Pass provider review', 'go-live.md', 'the provider reviews anything before production use'],
  ['10.1', 'Notice changes and deprecations', 'operate.md', 'always'],
  ['10.2', 'Migrate versions', 'operate.md', 'the API has more than one version in service, or the provider has published a migration'],
  ['10.3', 'Know if the provider is down', 'operate.md', 'always'],
  ['10.4', 'Debug production problems', 'operate.md', 'always'],
  ['10.6', 'Rotate, revoke or remove an integration', 'operate.md', 'always'],
  ['10.7', 'Track usage and cost', 'operate.md', 'item 1.4 applies'],
  ['11.2', 'Ask the user for business inputs', 'working-rules.md', 'any recipe needs a decision only the user can make'],
  ['11.3', 'Tell the user the right thing', 'working-rules.md', 'any step needs the user to act, or to learn a result'],
  ['11.4', 'Avoid known mistakes', 'working-rules.md', 'always'],
  ['11.7', 'Follow SDK conventions', 'working-rules.md', 'always', 'the SDK skills of each language'],
  ['12.6', 'Chain operations at run time', 'working-rules.md', 'an agent has to act on the API itself'],
  // Not an item of the taxonomy: the place for a rule of one operation that the business rules cannot cite.
  ['13.1', 'Rules of single operations that only the provider\'s site states', 'operation-rules.md', 'the provider\'s own site states a rule of one operation that neither the definition nor the project\'s docs state'],
].map(([id, name, home, when, carried]) => ({ id, name, home, when, carried: carried || null }));
const ITEM = new Map(ITEMS.map((x) => [x.id, x]));

const HOMES = {
  'decide.md': ['Choose and scope', 'Pricing and terms, the surfaces of the API, and the goals this plugin serves.'],
  'domain.md': ['Domain model', 'The entities of the API, how they relate and change state, and how to read the setup of one account.'],
  'access.md': ['Access', 'Credentials, environments, permissions and how secrets are handled.'],
  'calls.md': ['Calls', 'The API version, the base URL and the headers every call needs.'],
  'responses.md': ['Responses', 'Response shapes, paging, errors and limits of the API as a whole.'],
  'reliability.md': ['Reliability', 'Repeatable writes, caching and race conditions.'],
  'operation-rules.md': ['Rules of single operations', 'Rules of one operation that the provider\'s site states and its definition does not. The other rules of each operation are in business-rules/.'],
  'events.md': ['Events and webhooks', 'Verifying deliveries, the event catalog, ordering and retries.'],
  'frontend.md': ['Provider UI', 'What the provider shows the end user and how the app wires it.'],
  'data.md': ['Data', 'Objects to create first, what to store, and how access is decided.'],
  'testing.md': ['Testing', 'Checks before a call runs, test data, simulated events, automated tests and the first real call.'],
  'go-live.md': ['Go live', 'Moving to production: the steps, the variables and addresses, and provider reviews.'],
  'operate.md': ['Operate', 'Changes and migrations, provider status, debugging, rotating and removing credentials, usage and cost.'],
  'working-rules.md': ['Working rules', 'How an agent works with this API: inputs to ask for, fixed messages, rules and scripts.'],
};

// Sizes are estimates: characters divided by four. The limits are starting values.
const LIMITS = { skill: 5000, file: 4000, recipe: 2500, adapter: 2000, description: 1024 };
const tokens = (s) => Math.ceil(s.length / 4);

const SOURCE_KINDS = ['spec', 'docs', 'web', 'live', 'authored', 'sdk', 'pattern'];
const EVIDENCE = ['stated', 'observed', 'both', 'authored', 'pattern'];
const variantsOf = (r) => (Array.isArray(r.variant) ? r.variant : r.variant ? [r.variant] : []);
const LANGUAGES = { typescript: 'TypeScript', python: 'Python', dotnet: 'C#', java: 'Java' };
const CODE_FOLDERS = ['templates', 'scripts', 'tests'];
const HEADED = new Set(['.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.py', '.cs', '.java', '.kt', '.sql', '.sh', '.html', '.css']);

// ---------- small helpers ----------

const die = (msg) => { console.error(`error: ${msg}`); process.exit(1); };
const isFile = (f) => { try { return fs.statSync(f).isFile(); } catch { return false; } };
const isDir = (f) => { try { return fs.statSync(f).isDirectory(); } catch { return false; } };
const readText = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '');
const rel = (from, p) => path.relative(from, p).split(path.sep).join('/');
const slugOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const sentence = (s) => (/[.!?:]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const plural = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
const natural = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const today = () => new Date().toISOString().slice(0, 10);
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const oneLine = (s) => typeof s === 'string' && s.trim() !== '' && !/[\r\n]/.test(s);

function walk(dir, depth = 8) {
  if (!isDir(dir) || depth < 0) return [];
  return fs.readdirSync(dir).sort(natural).flatMap((name) => {
    const p = path.join(dir, name);
    return isDir(p) ? (name === 'node_modules' || name === '.git' ? [] : walk(p, depth - 1)) : [p];
  });
}

function parseArgs(argv) {
  const opts = { _: [] };
  for (let k = 0; k < argv.length; k++) {
    const a = argv[k];
    if (a === '--input' || a === '-i') opts.input = argv[++k];
    else if (a === '--plugin') opts.plugin = argv[++k];
    else if (a === '--percent') opts.percent = Number(argv[++k]);
    else if (a === '--draft') opts.draft = true;
    else if (a === '--final') opts.final = true;
    else if (a === '--check') opts.check = true;
    else if (a.startsWith('-')) die(`unknown option ${a}`);
    else opts._.push(a);
  }
  return opts;
}

function project(input) {
  const root = path.resolve(input || '.');
  const src = path.join(root, 'src');
  if (!isDir(src)) die(`${root} holds no src/ directory. Run from the project root (the directory that contains src/), or pass --input <project root>.`);
  return { root, src, work: path.join(root, 'guide-work'), out: path.join(src, 'guide') };
}

// ---------- YAML (the subset API definitions use) ----------

function parseYaml(text, file = 'yaml') {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const anchors = new Map();
  let i = 0;
  const fail = (msg, n = i) => { throw new Error(`${file}:${n + 1}: ${msg}`); };
  const blank = (s) => /^\s*(#.*)?$/.test(s) || /^(---|\.\.\.)(\s.*)?$/.test(s) || /^%/.test(s);
  const indentOf = (s) => s.match(/^ */)[0].length;
  const skip = () => { while (i < lines.length && blank(lines[i])) i++; };
  const uncomment = (s) => {
    let q = null;
    for (let k = 0; k < s.length; k++) {
      const c = s[k];
      if (q) { if (c === q && !(q === '"' && s[k - 1] === '\\')) q = null; } else if (c === '"' || c === "'") { if (k === 0 || /[\s,[{:]/.test(s[k - 1])) q = c; } else if (c === '#' && (k === 0 || /\s/.test(s[k - 1]))) return s.slice(0, k);
    }
    return s;
  };
  const typed = (s) => {
    if (s === '' || s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
    if (/^(true|True|TRUE)$/.test(s)) return true;
    if (/^(false|False|FALSE)$/.test(s)) return false;
    if (/^[-+]?(0|[1-9][0-9]*)$/.test(s)) return Number(s);
    if (/^[-+]?(\.[0-9]+|[0-9]+(\.[0-9]*)?)([eE][-+]?[0-9]+)?$/.test(s)) return Number(s);
    return s;
  };
  const dq = (s) => s.replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)/g, (m, e) => {
    if (e[0] === 'u' || e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return { n: '\n', t: '\t', r: '\r', 0: '\0', '"': '"', '\\': '\\', '/': '/', ' ': ' ' }[e] ?? e;
  });
  const fold = (parts) => {
    let out = '';
    parts.forEach((p, k) => { out += p === '' ? '\n' : (k > 0 && parts[k - 1] !== '' ? ' ' : '') + p; });
    return out;
  };
  // A quoted scalar that starts at s (a quote first); it may run over the next lines. Returns the value, what follows it.
  const quoted = (s) => {
    const q = s[0];
    let buf = s.slice(1);
    const parts = [];
    for (;;) {
      let end = -1;
      for (let k = 0; k < buf.length; k++) {
        if (q === '"' && buf[k] === '\\') { k++; continue; }
        if (buf[k] === q) { if (q === "'" && buf[k + 1] === "'") { k++; continue; } end = k; break; }
      }
      if (end >= 0) {
        parts.push(parts.length ? buf.slice(0, end).trim() : buf.slice(0, end));
        const body = parts.length > 1 ? fold(parts.map((p, k) => (k === 0 ? p.trimEnd() : p))) : parts[0];
        return { value: q === '"' ? dq(body) : body.replace(/''/g, "'"), rest: buf.slice(end + 1) };
      }
      parts.push(parts.length ? buf.trim() : buf);
      if (++i >= lines.length) fail('a quoted text is not closed');
      buf = lines[i];
    }
  };
  // Flow collections: [a, b] and {a: b}, possibly over several lines.
  const flow = (s) => {
    let depth = 0; let q = null; let buf = '';
    for (;;) {
      for (let k = 0; k < s.length; k++) {
        const c = s[k];
        if (q) { if (c === q && !(q === '"' && s[k - 1] === '\\')) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '[' || c === '{') depth++; else if (c === ']' || c === '}') depth--;
      }
      buf += s;
      if (depth <= 0 && !q) break;
      if (++i >= lines.length) fail('a [ ] or { } collection is not closed');
      s = ` ${uncomment(lines[i]).trim()}`;
    }
    let p = 0;
    const ws = () => { while (p < buf.length && /\s/.test(buf[p])) p++; };
    const scalar = (stops) => {
      ws();
      if (buf[p] === '"' || buf[p] === "'") {
        const q2 = buf[p]; let k = p + 1; let out = '';
        for (; k < buf.length; k++) {
          if (q2 === '"' && buf[k] === '\\') { out += buf[k] + buf[k + 1]; k++; continue; }
          if (buf[k] === q2) { if (q2 === "'" && buf[k + 1] === "'") { out += "'"; k++; continue; } break; }
          out += buf[k];
        }
        p = k + 1;
        return q2 === '"' ? dq(out) : out;
      }
      let k = p;
      while (k < buf.length && !stops.includes(buf[k]) && !(buf[k] === ':' && (k + 1 >= buf.length || /[\s,\]}]/.test(buf[k + 1])) && stops.includes(':'))) k++;
      const raw = buf.slice(p, k).trim();
      p = k;
      return typed(raw);
    };
    const value = () => {
      ws();
      if (buf[p] === '[') {
        p++; const arr = [];
        for (;;) { ws(); if (buf[p] === ']') { p++; break; } arr.push(value()); ws(); if (buf[p] === ',') p++; else if (buf[p] !== ']') fail('expected , or ] in a [ ] collection'); }
        return arr;
      }
      if (buf[p] === '{') {
        p++; const obj = {};
        for (;;) {
          ws(); if (buf[p] === '}') { p++; break; }
          const key = String(scalar([',', '}', ':'])); ws();
          if (buf[p] === ':') { p++; obj[key] = value(); } else obj[key] = null;
          ws(); if (buf[p] === ',') p++; else if (buf[p] !== '}') fail('expected , or } in a { } collection');
        }
        return obj;
      }
      return scalar([',', ']', '}']);
    };
    return value();
  };
  // A literal (|) or folded (>) block under a key or dash at `parent` indent.
  const block = (header, parent) => {
    const m = header.match(/^([|>])([+-]?)([1-9]?)([+-]?)\s*$/);
    if (!m) fail(`cannot read the block header "${header}"`);
    const chomp = m[2] || m[4]; let ind = m[3] ? parent + Number(m[3]) : null;
    const got = [];
    i++;
    for (; i < lines.length; i++) {
      const l = lines[i];
      if (l.trim() === '') { got.push(''); continue; }
      const n = indentOf(l);
      if (ind === null) { if (n <= parent) break; ind = n; }
      if (n < ind) break;
      got.push(l.slice(ind));
    }
    while (got.length && got[got.length - 1] === '') got.pop();
    let body;
    if (m[1] === '|') body = got.join('\n');
    else {
      body = '';
      got.forEach((g, k) => {
        if (k === 0) { body += g; return; }
        const prev = got[k - 1];
        if (g === '') body += '\n'; else if (prev === '') body += g; else if (/^\s/.test(g) || /^\s/.test(prev)) body += `\n${g}`; else body += ` ${g}`;
      });
    }
    return chomp === '-' ? body : `${body}\n`;
  };
  // The value written after "key:" or "- " on line i, whose owner sits at `parent` indent. Leaves i past the value.
  const inline = (rest, parent) => {
    let s = rest.trim();
    let anchor = null;
    const am = s.match(/^&([^\s]+)\s*/);
    if (am) { anchor = am[1]; s = s.slice(am[0].length); }
    const keep = (v) => { if (anchor) anchors.set(anchor, v); return v; };
    if (s.startsWith('!!')) s = s.replace(/^!![a-z]+\s*/, '');
    if (s === '' || s.startsWith('#')) {
      i++; skip();
      if (i >= lines.length) return keep(null);
      const n = indentOf(lines[i]);
      if (n > parent) return keep(node(n, parent));
      if (n === parent && /^-(\s|$)/.test(lines[i].trim())) return keep(seq(n));
      return keep(null);
    }
    if (s[0] === '|' || s[0] === '>') return keep(block(uncomment(s).trim(), parent));
    if (s[0] === '*') { i++; const name = uncomment(s).trim().slice(1); if (!anchors.has(name)) fail(`unknown alias *${name}`, i - 1); return anchors.get(name); }
    if (s[0] === '"' || s[0] === "'") { const r = quoted(s); i++; return keep(r.value); }
    if (s[0] === '[' || s[0] === '{') { const v = flow(uncomment(s)); i++; return keep(v); }
    const parts = [uncomment(s).trim()];
    i++;
    for (; i < lines.length; i++) {
      const l = lines[i];
      if (l.trim() === '') { let j = i + 1; while (j < lines.length && lines[j].trim() === '') j++; if (j < lines.length && indentOf(lines[j]) > parent && !/^\s*#/.test(lines[j])) { parts.push(''); continue; } break; }
      if (indentOf(l) <= parent || /^\s*#/.test(l)) break;
      parts.push(uncomment(l).trim());
    }
    return keep(parts.length === 1 ? typed(parts[0]) : fold(parts));
  };
  const splitKey = (content) => {
    if (content[0] === '"' || content[0] === "'") {
      const q = content[0]; let k = 1;
      for (; k < content.length; k++) { if (q === '"' && content[k] === '\\') { k++; continue; } if (content[k] === q) { if (q === "'" && content[k + 1] === "'") { k++; continue; } break; } }
      const after = content.slice(k + 1);
      const m = after.match(/^\s*:(\s|$)/);
      if (!m) return null;
      const raw = content.slice(1, k);
      return { key: q === '"' ? dq(raw) : raw.replace(/''/g, "'"), rest: after.slice(m[0].length) };
    }
    if (/^[[{|>*&!%@`]/.test(content) || /^-(\s|$)/.test(content)) return null;
    const m = content.match(/:(\s|$)/);
    if (!m) return null;
    const key = content.slice(0, m.index).trim();
    if (key === '' || /\s#/.test(key)) return null;
    return { key, rest: content.slice(m.index + 1) };
  };
  function map(ind) {
    const obj = {};
    for (;;) {
      skip();
      if (i >= lines.length) break;
      const n = indentOf(lines[i]);
      if (n < ind) break;
      if (n > ind) fail('unexpected indentation');
      const content = lines[i].slice(n);
      if (content.startsWith('? ')) {
        const k = content.slice(2).trim().replace(/^(['"])(.*)\1$/, '$2');
        i++; skip();
        if (i >= lines.length || indentOf(lines[i]) !== ind || lines[i].slice(ind)[0] !== ':') fail('expected ": value" after a "? key" line');
        const after = lines[i].slice(ind + 1); const gap = after.match(/^ */)[0].length; const rest = after.slice(gap);
        if (rest && (splitKey(rest) || /^-(\s|$)/.test(rest))) { const at = ind + 1 + gap; lines[i] = ' '.repeat(at) + rest; obj[k] = node(at, ind); } else obj[k] = inline(rest, ind);
        continue;
      }
      const kv = splitKey(content);
      if (!kv) { if (/^-(\s|$)/.test(content)) break; fail('expected "key: value"'); }
      const value = inline(kv.rest, ind);
      if (kv.key === '<<') { for (const part of Array.isArray(value) ? value : [value]) if (part && typeof part === 'object') for (const [a, b] of Object.entries(part)) if (!(a in obj)) obj[a] = b; } else obj[kv.key] = value;
    }
    return obj;
  }
  function seq(ind) {
    const arr = [];
    for (;;) {
      skip();
      if (i >= lines.length) break;
      const n = indentOf(lines[i]);
      if (n !== ind || !/^-(\s|$)/.test(lines[i].slice(n))) { if (n > ind) fail('unexpected indentation in a list'); break; }
      const after = lines[i].slice(n + 1);
      const gap = after.match(/^ */)[0].length;
      const rest = after.slice(gap);
      if (rest === '' || rest.startsWith('#')) { arr.push(inline('', ind)); continue; }
      const at = n + 1 + gap;
      if (splitKey(rest) || /^-(\s|$)/.test(rest)) { lines[i] = ' '.repeat(at) + rest; arr.push(node(at, ind)); } else arr.push(inline(rest, ind));
    }
    return arr;
  }
  function node(ind, parent) {
    skip();
    if (i >= lines.length) return null;
    const content = lines[i].slice(indentOf(lines[i]));
    if (/^-(\s|$)/.test(content)) return seq(ind);
    if (content.startsWith('? ') || splitKey(content)) return map(ind);
    return inline(content, parent);
  }
  skip();
  if (i >= lines.length) return null;
  const doc = node(indentOf(lines[i]), -1);
  skip();
  if (i < lines.length) fail('could not read the rest of the file from here');
  return doc;
}

// ---------- the API definition ----------

function readDefinition(file) {
  const text = readText(file);
  let doc;
  try { doc = /\.json$/i.test(file) ? JSON.parse(text) : parseYaml(text, file); } catch (e) { return { error: e.message }; }
  if (!doc || typeof doc !== 'object' || !(doc.openapi || doc.swagger)) return null;
  return { doc };
}

const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'options', 'head', 'trace'];

function deref(doc, node, seen = new Set()) {
  let n = node;
  while (n && typeof n === 'object' && typeof n.$ref === 'string' && n.$ref.startsWith('#/') && !seen.has(n.$ref)) {
    seen.add(n.$ref);
    n = n.$ref.slice(2).split('/').map((k) => k.replace(/~1/g, '/').replace(/~0/g, '~')).reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), doc);
  }
  return n;
}

function loadApi(prj) {
  const dir = path.join(prj.src, 'spec');
  if (!isDir(dir)) die(`${rel(prj.root, dir)} does not exist. The API definition goes in src/spec/.`);
  const defs = []; const unread = [];
  for (const f of walk(dir, 3)) {
    if (!/\.(json|ya?ml)$/i.test(f)) continue;
    const got = readDefinition(f);
    if (got && got.error) unread.push(`${rel(prj.src, f)}: ${got.error}`); else if (got) defs.push({ file: rel(prj.src, f), doc: got.doc });
  }
  if (defs.length === 0) {
    die(`no API definition could be read under src/spec/.${unread.length ? `\n  ${unread.join('\n  ')}\n  If a YAML file cannot be read, convert it to OpenAPI JSON ("apimatic api transform --format oas3 --file <the file>") and put the JSON in src/spec/ in its place.` : ''}`);
  }
  const ops = [];
  for (const d of defs) {
    for (const [route, rawItem] of Object.entries(d.doc.paths || {})) {
      const item = deref(d.doc, rawItem) || {};
      for (const m of METHODS) {
        if (!item[m] || typeof item[m] !== 'object') continue;
        const op = item[m];
        ops.push({ id: op.operationId || null, name: op.operationId || `${m.toUpperCase()} ${route}`, method: m.toUpperCase(), route, op, item, def: d });
      }
    }
  }
  const byName = new Map();
  for (const o of ops) { byName.set(o.name, o); byName.set(`${o.method} ${o.route}`, o); }
  return { title: String(defs[0].doc.info?.title || 'API').trim(), defs, ops, byName, unread };
}

// ---------- facts: what the definition states ----------

function cmdFacts(prj) {
  const api = loadApi(prj);
  const out = [`# ${api.title}: what the API definition states`, '',
    'Written by `guide.mjs facts`. Use it to decide which items apply and which variant, and as a pointer to where a rule is stated.',
    'A fact here is not a record: write the record, with a `spec` source and an exact quote from the file, or an `sdk` source.', ''];
  for (const u of api.unread) out.push(`> Not read: ${u}`, '');
  const count = (map, k) => map.set(k, (map.get(k) || 0) + 1);
  const top = (map, n = 12) => [...map.entries()].sort((a, b) => b[1] - a[1] || natural(String(a[0]), String(b[0]))).slice(0, n).map(([k, v]) => `\`${k}\` (${v})`).join(', ') || 'none';
  for (const d of api.defs) {
    const doc = d.doc; const ops = api.ops.filter((o) => o.def === d);
    out.push(`## ${d.file}`, '');
    out.push(`- Format: ${doc.openapi ? `OpenAPI ${doc.openapi}` : `Swagger ${doc.swagger}`}. Title: ${doc.info?.title ?? 'none'}. \`info.version\`: ${doc.info?.version ?? 'none'}.`);
    out.push(`- Operations: ${ops.length} (${METHODS.map((m) => [m, ops.filter((o) => o.method === m.toUpperCase()).length]).filter(([, k]) => k).map(([m, k]) => `${k} ${m.toUpperCase()}`).join(', ') || 'none'}). Writes (not GET, HEAD or OPTIONS): ${ops.filter((o) => !['GET', 'HEAD', 'OPTIONS'].includes(o.method)).length}.`, '');

    out.push('### Servers and environments (items 3.2, 5.5)', '');
    const servers = doc.servers || (doc.host ? (doc.schemes || ['https']).map((s) => ({ url: `${s}://${doc.host}${doc.basePath || ''}` })) : []);
    if (servers.length === 0) out.push('- No server is declared.');
    for (const s of servers) out.push(`- \`${s.url}\`${s.description ? `: ${String(s.description).split('\n')[0]}` : ''}${s.variables && Object.keys(s.variables).length ? ` Variables: ${Object.entries(s.variables).map(([k, v]) => `\`${k}\` (default \`${v?.default}\`${v?.enum ? `, one of ${v.enum.map((e) => `\`${e}\``).join(', ')}` : ''})`).join('; ')}.` : ''}`);
    const serverOverrides = ops.filter((o) => o.op.servers || o.item.servers).length;
    if (serverOverrides) out.push(`- ${plural(serverOverrides, 'operation')} declare servers of their own.`);
    if ((doc.servers || []).length > 1 && !doc.info?.['x-server-configuration'] && !doc['x-server-configuration']) out.push('- **Check the SDK:** the definition lists several servers and has no `x-server-configuration`. The SDK may then have no setting that selects an environment. If it has none, that is a fault of the definition (`references/sdk-check.md`).');
    out.push('');

    out.push('### Credentials and scopes (items 3.1, 3.3, 3.4)', '');
    const schemes = doc.components?.securitySchemes || doc.securityDefinitions || {};
    if (Object.keys(schemes).length === 0) out.push('- No security scheme is declared.');
    for (const [name, raw] of Object.entries(schemes)) {
      const s = deref(doc, raw) || {};
      const flows = s.flows ? Object.entries(s.flows) : s.flow ? [[s.flow, s]] : [];
      const where = s.type === 'apiKey' ? ` in ${s.in} \`${s.name}\`` : s.type === 'http' ? ` scheme \`${s.scheme}\`${s.bearerFormat ? ` (${s.bearerFormat})` : ''}` : '';
      out.push(`- \`${name}\`: ${s.type}${where}.${s.description ? ` ${String(s.description).split('\n')[0]}` : ''}`);
      for (const [flowName, f] of flows) out.push(`  - flow \`${flowName}\`: ${[f.authorizationUrl && `authorize ${f.authorizationUrl}`, f.tokenUrl && `token ${f.tokenUrl}`].filter(Boolean).join(', ') || 'no URLs'}. Scopes: ${Object.keys(f.scopes || {}).map((x) => `\`${x}\``).join(', ') || 'none'}.`);
    }
    const reqText = (req) => (Array.isArray(req) ? (req.length === 0 ? 'none (anonymous)' : req.map((alt) => Object.entries(alt || {}).map(([k, sc]) => `${k}${Array.isArray(sc) && sc.length ? `[${sc.join(' ')}]` : ''}`).join(' AND ') || 'anonymous').join(' OR ')) : null);
    out.push(`- Default requirement: ${reqText(doc.security) ?? 'none declared at the top'}.`);
    const perOp = new Map(); const scopeUse = new Map(); let xScopes = 0;
    for (const o of ops) {
      const t = reqText(o.op.security); if (t !== null) count(perOp, t);
      for (const alt of o.op.security || doc.security || []) for (const sc of Object.values(alt || {})) for (const x of sc || []) count(scopeUse, x);
      if (['x-scopes', 'x-required-scopes', 'x-permissions'].some((k) => (Array.isArray(o.op[k]) ? o.op[k].length > 0 : !!o.op[k]))) xScopes++;
    }
    if (perOp.size) out.push(`- Requirements set on operations: ${top(perOp, 8)}.`);
    if (scopeUse.size) out.push(`- Scopes named by requirements: ${top(scopeUse, 40)}.`);
    if (xScopes) out.push(`- ${plural(xScopes, 'operation')} name at least one scope in an extension (\`x-scopes\`, \`x-required-scopes\` or \`x-permissions\`).`);
    out.push('');

    out.push('### Version (item 5.3)', '');
    const versioned = new Map();
    for (const o of ops) { const m = o.route.match(/\/v(\d+(?:\.\d+)?)(\/|$)/i); if (m) count(versioned, `v${m[1]}`); }
    const params = (o) => [...(o.item.parameters || []), ...(o.op.parameters || [])].map((p) => deref(doc, p)).filter(Boolean);
    // Names that mean paging wherever they stand, and names that mean it only in a query or beside one of the first.
    const snake = (name) => String(name).replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^A-Za-z0-9]+/g, '_').toLowerCase();
    const pagingName = (name) => /(^|_)cursor(_|$)|^((next_)?page|next|continuation)_token$|^(starting_after|ending_before)$/.test(snake(name));
    const pageSizeName = (name) => /^(page_size|per_page)$/.test(snake(name));
    const maybePaging = (name) => /^(limit|offset|page|per_?page|page_?size|page_?number|cursor|after|before|starting_?after|ending_?before|next|next_?token|page_?token|skip|top|max_?results|count|order_?by|sort)$/i.test(name);
    const versionHeaders = new Map(); const idemHeaders = new Map(); const pageParams = new Map();
    for (const o of ops) for (const p of params(o)) {
      if (p.in === 'header' && /version/i.test(p.name)) count(versionHeaders, p.name);
      if (p.in === 'header' && /idempot/i.test(p.name)) count(idemHeaders, p.name);
      if (p.in === 'query' && (maybePaging(p.name) || pagingName(p.name))) count(pageParams, p.name);
    }
    out.push(`- Version in the path: ${top(versioned)}. Version headers: ${top(versionHeaders)}.`, '');

    const deprecated = ops.filter((o) => o.op.deprecated === true);
    const deprecatedParams = ops.reduce((n, o) => n + params(o).filter((p) => p.deprecated === true).length, 0);
    let marks = 0; const markedSchemas = new Map();
    // A schema, without following references, so that a shared one counts once. A field may have any name ("default",
    // "example"), so the names under `properties` are not read as keywords; example data and allowed values are not schemas.
    const visit = (v, top) => {
      if (!v || typeof v !== 'object') return;
      if (Array.isArray(v)) { v.forEach((e) => visit(e, top)); return; }
      for (const [k, val] of Object.entries(v)) {
        if (['example', 'examples', 'default', 'enum', 'const'].includes(k)) continue;
        if (['properties', 'patternProperties'].includes(k) && val && typeof val === 'object') { for (const field of Object.values(val)) visit(field, top); continue; }
        if ((k === 'deprecated' && val === true) || (/^x-.*deprecat/i.test(k) && val && (!Array.isArray(val) || val.length))) { marks++; if (top) count(markedSchemas, top); } else visit(val, top);
      }
    };
    for (const [name, sch] of Object.entries(doc.components?.schemas || doc.definitions || {})) visit(sch, name);
    // The schemas written in place: in operations, webhooks and callbacks, and in shared parameters, bodies and responses.
    const visitIn = (part, top) => {
      if (!part || typeof part !== 'object' || part.$ref) return;
      visit(part.schema, top);
      for (const c of Object.values(part.content || {})) visit(c?.schema, top);
      for (const h of Object.values(part.headers || {})) visitIn(h, top);
    };
    const visited = new Set(); // a path item can be shared, and a callback can lead back to its own path
    const visitItem = (rawItem, name) => {
      const item = deref(doc, rawItem);
      if (!item || typeof item !== 'object' || visited.has(item)) return;
      visited.add(item);
      for (const p of item.parameters || []) visitIn(p, name);
      for (const m of METHODS) {
        const op = item[m]; if (!op || typeof op !== 'object') continue;
        const at = op.operationId || name;
        for (const part of [...(op.parameters || []), op.requestBody, ...Object.values(op.responses || {})]) visitIn(part, at);
        for (const cb of Object.values(op.callbacks || {})) if (cb && !cb.$ref) for (const [url, it] of Object.entries(cb)) visitItem(it, url);
      }
    };
    for (const items of [doc.paths, doc.webhooks || doc['x-webhooks']]) for (const [name, item] of Object.entries(items || {})) visitItem(item, name);
    for (const parts of [doc.components?.parameters || doc.parameters, doc.components?.requestBodies, doc.components?.responses || doc.responses, doc.components?.headers]) for (const [name, part] of Object.entries(parts || {})) visitIn(part, name);
    out.push('### Deprecations (items 10.1, 10.2)', '');
    out.push(`- Operations marked deprecated: ${deprecated.length}${deprecated.length ? `: ${deprecated.slice(0, 60).map((o) => `\`${o.name}\``).join(', ')}${deprecated.length > 60 ? ', ...' : ''}` : ''}. Parameters marked deprecated: ${deprecatedParams}. Marks inside schemas (fields, values): ${marks}${marks ? `, in ${top(markedSchemas, 30)}` : ''}.`, '');

    out.push('### Lists and paging (item 6.2)', '');
    out.push(`- Query parameters that look like paging or ordering, with the number of operations that take them: ${top(pageParams, 20)}.`);
    // Paging sent in the request body: the body's own fields, and those of an object named for it (`pagination.cursor`).
    const bodyPaging = new Map();
    for (const o of ops) {
      const fields = new Map();
      const read = (node, prefix, above) => {
        const n = deref(doc, node); if (!n || typeof n !== 'object' || above.has(n)) return;
        const here = new Set(above).add(n);
        for (const [k, raw] of Object.entries(n.properties || {})) { const f = deref(doc, raw) || {}; fields.set(prefix + k, [k, f]); if (!prefix && /^(page|paging|pagination)$/i.test(k)) read(f, `${k}.`, here); }
        for (const key of ['allOf', 'oneOf', 'anyOf']) for (const sub of Array.isArray(n[key]) ? n[key] : []) read(sub, prefix, here);
      };
      for (const c of Object.values(deref(doc, o.op.requestBody)?.content || {})) read(c?.schema, '', new Set());
      for (const p of params(o)) if (p.in === 'body') read(p.schema, '', new Set()); else if (p.in === 'formData') fields.set(p.name, [p.name, p]);
      const isNumber = (f) => [f.type].flat().some((t) => t === 'integer' || t === 'number');
      const has = (re) => [...fields.values()].some(([k, f]) => re.test(snake(k)) && isNumber(f));
      const inPagingObject = [...fields].some(([name, [k]]) => name !== k && maybePaging(k));
      if (!inPagingObject && !(has(/^limit$/) && has(/^(offset|page)$/)) && ![...fields.values()].some(([k, f]) => pagingName(k) || (pageSizeName(k) && isNumber(f)))) continue;
      for (const [name, [k]] of fields) if (pagingName(k) || maybePaging(k)) count(bodyPaging, name);
    }
    if (bodyPaging.size) out.push(`- Fields of a request body that look like paging or ordering, with the number of operations that take them: ${top(bodyPaging, 20)}.`);
    const xPage = ops.filter((o) => Object.keys(o.op).some((k) => /^x-.*pag/i.test(k))).length;
    if (xPage) out.push(`- ${plural(xPage, 'operation')} carry a pagination extension.`);
    out.push('');

    out.push('### Errors and limits (items 6.3, 6.4)', '');
    const statuses = new Map(); const errorSchemas = new Map(); const errorTypes = new Map(); const limitHeaders = new Map();
    const responseTypes = new Map(); const requestTypes = new Map();
    for (const o of ops) {
      for (const t of Object.keys(deref(doc, o.op.requestBody)?.content || {})) count(requestTypes, t);
      for (const t of o.op.consumes || []) count(requestTypes, t);
      for (const [code, rawR] of Object.entries(o.op.responses || {})) {
        const r = deref(doc, rawR) || {};
        const isError = /^[45]/.test(code) || code === 'default';
        if (isError) count(statuses, code);
        for (const h of Object.keys(r.headers || {})) if (/rate.?limit|retry-after|quota/i.test(h)) count(limitHeaders, h);
        for (const [t, c] of Object.entries(r.content || {})) {
          if (isError) { count(errorTypes, t); if (c?.schema?.$ref) count(errorSchemas, c.schema.$ref.split('/').pop()); } else count(responseTypes, t);
        }
        if (isError && r.schema?.$ref) count(errorSchemas, r.schema.$ref.split('/').pop());
      }
    }
    out.push(`- Error statuses declared, with the number of operations: ${top(statuses, 20)}.`);
    out.push(`- Error body schemas: ${top(errorSchemas, 10)}. Error media types: ${top(errorTypes, 6)}.`);
    out.push(`- Limit headers on responses: ${top(limitHeaders)}.`, '');

    out.push('### Repeatable writes (item 6.5)', '');
    out.push(`- Idempotency headers, with the number of operations that take them: ${top(idemHeaders)}.`, '');

    out.push('### Bodies and streams (items 5.1, 6.1)', '');
    out.push(`- Request media types: ${top(requestTypes, 8)}. Success media types: ${top(responseTypes, 8)}.`, '');

    out.push('### Webhooks and callbacks (items 7.2, 7.3)', '');
    const hooks = Object.keys(doc.webhooks || doc['x-webhooks'] || {});
    // The fields of a request body that declare a default, as paths (trial_period.requires_payment_method).
    const defaultsOf = (o) => {
      const found = new Set();
      const walk = (node, above, at, depth) => {
        const n = deref(doc, node); if (!n || typeof n !== 'object' || above.has(n) || depth > 12 || found.size >= 200) return;
        const here = new Set(above).add(n);
        for (const [k, prop] of Object.entries(n.properties || {})) { const d = deref(doc, prop); if (d && typeof d === 'object') { const name = at ? `${at}.${k}` : k; if (d.default !== undefined) found.add(name); walk(d, here, name, depth + 1); } }
        for (const key of ['allOf', 'oneOf', 'anyOf']) for (const sub of Array.isArray(n[key]) ? n[key] : []) walk(sub, here, at, depth + 1);
        if (n.items) walk(n.items, here, `${at}[]`, depth + 1);
      };
      for (const c of Object.values(deref(doc, o.op.requestBody)?.content || {})) walk(c?.schema, new Set(), '', 0);
      return [...found];
    };
    const listDefaults = (list) => list.slice(0, 40).map(([o, names]) => `\`${o.name}\` (${names.slice(0, 12).join(', ')}${names.length > 12 ? `, and ${names.length - 12} more` : ''})`).join(', ') + (list.length > 40 ? ', ...' : '');
    const updates = ops.filter((x) => ['PATCH', 'PUT'].includes(x.method)).map((o) => [o, defaultsOf(o)]).filter(([, names]) => names.length);
    if (updates.length) out.push(`- **Check the SDK:** ${plural(updates.length, 'update operation')} (PATCH or PUT) ${updates.length === 1 ? 'declares' : 'declare'} a default for a field of the request body: ${listDefaults(updates)}. An SDK may send a declared default for a field the caller leaves out, so an update of one field would change the others, or be refused (\`references/sdk-check.md\`).`);
    const actions = ops.filter((x) => x.method === 'POST' && /\{[^}]+\}/.test(x.route)).map((o) => [o, defaultsOf(o)]).filter(([, names]) => names.length);
    if (actions.length) out.push(`- **Check the SDK:** ${plural(actions.length, 'POST operation')} on an existing object ${actions.length === 1 ? 'declares' : 'declare'} a default for a field of the request body: ${listDefaults(actions)}. For an action (pause, cancel, resume) a default the SDK sends can make the provider refuse the call; for an operation that creates something under the object it is expected (\`references/sdk-check.md\`).`);
    const callbacks = ops.filter((o) => o.op.callbacks).length;
    const hookMap = doc.webhooks || doc['x-webhooks'] || {};
    const sameName = hooks.filter((h) => {
      const item = deref(doc, hookMap[h]) || {};
      return METHODS.some((m) => Object.values(deref(doc, item[m]?.requestBody)?.content || {}).some((c) => Object.values(deref(doc, c?.schema)?.properties || {}).some((prop) => { const e = deref(doc, prop)?.enum; return Array.isArray(e) && e.length > 1 && e.includes(h); })));
    });
    if (sameName.length) out.push(`- **Check the SDK:** in ${plural(sameName.length, 'webhook')} the field that names the event allows other events' names too, so an SDK may not tell the events apart (\`references/sdk-check.md\`).`);
    out.push(`- Webhooks declared: ${hooks.length}${hooks.length ? `: ${hooks.slice(0, 80).map((h) => `\`${h}\``).join(', ')}${hooks.length > 80 ? ', ...' : ''}` : ''}.`);
    if (callbacks) out.push(`- ${plural(callbacks, 'operation')} declare callbacks.`);
    out.push('');

    out.push('### Areas and operations', '');
    const tags = new Map();
    for (const o of ops) for (const t of o.op.tags?.length ? o.op.tags : ['(no tag)']) count(tags, t);
    out.push(`- Areas (tags), with the number of operations: ${top(tags, 60)}.`, '');
    out.push('Name an operation in a record or a recipe by the first column.', '', '| Name | Route | Summary |', '|---|---|---|');
    for (const o of ops) out.push(`| \`${o.name}\` | \`${o.method} ${o.route}\` | ${String(o.op.summary || '').replace(/\|/g, '/').split('\n')[0]} |`);
    out.push('');
  }
  fs.mkdirSync(prj.work, { recursive: true });
  const file = path.join(prj.work, 'spec-facts.md');
  fs.writeFileSync(file, `${out.join('\n')}\n`);
  console.log(`${rel(prj.root, file)}: ${plural(api.defs.length, 'definition')}, ${plural(api.ops.length, 'operation')}.`);
}

// ---------- the working files ----------

function jsonLines(file, errors) {
  if (!isFile(file)) return [];
  const rows = [];
  readText(file).split('\n').forEach((l, k) => {
    if (!l.trim()) return;
    try { rows.push({ at: `${path.basename(file)}:${k + 1}`, file, line: k, r: JSON.parse(l) }); } catch (e) { errors.push(`${path.basename(file)}:${k + 1}: not JSON (${e.message})`); }
  });
  return rows;
}

function loadWork(prj) {
  const errors = [];
  const dir = path.join(prj.work, 'records');
  const records = isDir(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort(natural).flatMap((f) => jsonLines(path.join(dir, f), errors)) : [];
  const applies = jsonLines(path.join(prj.work, 'applies.jsonl'), errors);
  const rdir = path.join(prj.work, 'recipes');
  const recipes = [];
  if (isDir(rdir)) for (const f of fs.readdirSync(rdir).filter((x) => x.endsWith('.json')).sort(natural)) {
    try { recipes.push({ at: `recipes/${f}`, id: f.replace(/\.json$/, ''), r: JSON.parse(readText(path.join(rdir, f))) }); } catch (e) { errors.push(`recipes/${f}: not JSON (${e.message})`); }
  }
  const plan = path.join(prj.work, 'plan.md');
  knowCredentials([...[...records, ...recipes].map((x) => JSON.stringify(x.r)), isFile(plan) ? readText(plan) : ''].join('\n'));
  return { records, applies, recipes, errors };
}

const live = (work) => work.records.filter((x) => x.r.removed === undefined);

function saveRecords(work) {
  const byFile = new Map();
  for (const x of work.records) { if (!byFile.has(x.file)) byFile.set(x.file, []); byFile.get(x.file).push(x); }
  for (const [file, rows] of byFile) fs.writeFileSync(file, `${rows.map((x) => JSON.stringify(x.r)).join('\n')}\n`);
}

const SECRETS = [
  /\b(sk|rk|pk)_live_[A-Za-z0-9]{12,}/, /\bsk_test_[A-Za-z0-9]{20,}/, /\bpdl_(live|sdbx)_apikey_[A-Za-z0-9_]{12,}/, /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /\bxox[baprs]-[A-Za-z0-9-]{10,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /\b(ntn|nrt|secret)_(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[a-z])(?=[A-Za-z0-9]*[A-Z])[A-Za-z0-9]{20,}/, /\bBearer\s+[A-Za-z0-9._~+/-]{24,}=*/,
  /\b(api[_-]?key|secret|token|password|passwd|authorization)\\?["']?\s*[:=]\s*\\?["'](?=[^"'\\]*\d)(?=[^"'\\]*[A-Za-z])[A-Za-z0-9_\-+/=]{24,}\\?["']/i,
];
// The credential variables the plan, the records and the recipes name, with their values when this shell has them: a format list never
// knows every provider. Only names that end in a word for a secret count (not TOKEN_URL), and only values long and mixed enough not to be a word.
const CREDENTIALS = new Map();
function knowCredentials(text) {
  CREDENTIALS.clear();
  for (const name of new Set(text.match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g) || [])) {
    const value = (process.env[name] || '').trim();
    if (!/_(KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIALS?|AUTH)(_(TEST|SANDBOX|DEV|STAGING|LIVE|PROD|PRODUCTION|\d+))?$/.test(name) || /(^|_)(PUBLIC|PUBLISHABLE)(_|$)/.test(name)) continue;
    if (value.length >= 16 && /\d/.test(value) && /[A-Za-z]/.test(value) && !/\s|^[a-z]+:\/\//i.test(value)) CREDENTIALS.set(name, value);
  }
}
// What was found, never the value: a pattern of the list, or the name of the variable.
const secretIn = (text) => SECRETS.find((re) => re.test(text)) || [...CREDENTIALS].filter(([, value]) => text.includes(value)).map(([name]) => `the value of ${name}; if that is a fixed test credential, unset the variable in this shell`)[0] || null;

function checkSource(s, where, prj, api, errors) {
  const p = (msg) => errors.push(`${where}: ${msg}`);
  if (!s || typeof s !== 'object' || !SOURCE_KINDS.includes(s.kind)) return p(`a source needs "kind", one of ${SOURCE_KINDS.join(', ')}`);
  const quote = () => { if (!oneLine(s.quote)) p(`a ${s.kind} source needs "quote", the exact words, on one line`); else if (s.quote.length > 300) p('a quote is at most 300 characters'); };
  if (s.kind === 'spec' || s.kind === 'docs') {
    const under = s.kind === 'spec' ? 'spec/' : 'content/';
    if (typeof s.path !== 'string' || !s.path.startsWith(under) || s.path.includes('..')) p(`a ${s.kind} source needs "path" under ${under}, relative to src/`); else if (!isFile(path.join(prj.src, s.path))) p(`${s.path} does not exist under src/`);
    quote();
  } else if (s.kind === 'web') {
    if (typeof s.url !== 'string' || !/^https:\/\/\S+$/.test(s.url)) p('a web source needs "url", starting with https://');
    if (!isDate(s.read)) p('a web source needs "read", the date the page was read, as YYYY-MM-DD');
    if (typeof s.snapshot !== 'string' || !s.snapshot.startsWith('guide-work/web/') || s.snapshot.includes('..')) p('a web source needs "snapshot", the saved text of the page under guide-work/web/'); else if (!isFile(path.join(prj.root, s.snapshot))) p(`${s.snapshot} does not exist`);
    quote();
  } else if (s.kind === 'live') {
    if (!oneLine(s.environment)) p('a live source needs "environment"'); else if (/^(prod|production|live)$/i.test(s.environment) && !oneLine(s.approved_by)) p('a call outside the sandbox needs "approved_by", the person who agreed to it');
    if (s.operation !== 'n/a' && !(typeof s.operation === 'string' && api.byName.has(s.operation))) p(`a live source needs "operation", an operation of the definition or "n/a" (got ${JSON.stringify(s.operation)})`);
    if (!Number.isInteger(s.status)) p('a live source needs "status", the HTTP status as a number');
    if (!isDate(s.date)) p('a live source needs "date" as YYYY-MM-DD');
    if (typeof s.evidence !== 'string' || !s.evidence.startsWith('guide-work/live/') || s.evidence.includes('..')) p('a live source needs "evidence", a file under guide-work/live/'); else if (!isFile(path.join(prj.root, s.evidence))) p(`${s.evidence} does not exist`);
  } else if (s.kind === 'authored') {
    if (!oneLine(s.author)) p('an authored source needs "author"');
    if (!isDate(s.date)) p('an authored source needs "date" as YYYY-MM-DD');
    if (!oneLine(s.question)) p('an authored source needs "question", what the author was asked');
    if (s.answer !== undefined && !oneLine(s.answer)) p('"answer" of an authored source is one line: what the author said');
  } else if (s.kind === 'pattern') {
    if (!oneLine(s.reason)) p('a pattern source needs "reason", one line: why the guide recommends this although no source states it');
  } else if (s.kind === 'sdk') {
    if (typeof s.path !== 'string' || s.path.trim() === '' || s.path.includes('..') || path.isAbsolute(s.path)) p('an sdk source needs "path", a file of the SDK or the plugin, relative to the plugin root');
  }
}

function checkEvidence(r, where, errors) {
  if (!EVIDENCE.includes(r.evidence)) return errors.push(`${where}: "evidence" is one of ${EVIDENCE.join(', ')}`);
  const kinds = new Set((r.sources || []).map((s) => s?.kind));
  const stated = ['spec', 'docs', 'web', 'sdk'].some((k) => kinds.has(k));
  const need = { stated: stated, observed: kinds.has('live'), both: stated && kinds.has('live'), authored: kinds.has('authored'), pattern: kinds.has('pattern') }[r.evidence];
  if (!need) errors.push(`${where}: evidence "${r.evidence}" needs ${{ stated: 'a spec, docs, web or sdk source', observed: 'a live source', both: 'a live source and a spec, docs, web or sdk source', authored: 'an authored source', pattern: 'a pattern source' }[r.evidence]}`);
  if (r.evidence !== 'pattern' && kinds.size === 1 && kinds.has('pattern')) errors.push(`${where}: a record whose only source is a pattern has evidence "pattern"`);
}

function checkScope(scope, where, api, errors) {
  if (!Array.isArray(scope) || scope.length === 0) return errors.push(`${where}: "scope" is a list: ["api"], ["host:<name>"], or names of operations`);
  for (const u of scope) {
    if (u === 'api' || /^host:[a-z0-9]+(-[a-z0-9]+)*$/.test(u)) continue;
    if (typeof u !== 'string' || !api.byName.has(u)) errors.push(`${where}: scope ${JSON.stringify(u)} is not "api", "host:<name>" or an operation of the definition (see guide-work/spec-facts.md)`);
  }
  if (scope.some((u) => typeof u === 'string' && u.startsWith('host:')) && scope.length > 1) errors.push(`${where}: a host record has one scope entry, "host:<name>"`);
}

function checkRecord(x, prj, api, errors) {
  const r = x.r; const where = r.id ? `${x.at} (${r.id})` : x.at;
  if (r.removed !== undefined) { if (!r.id || !oneLine(r.removed)) errors.push(`${where}: a removed record keeps only "id" and "removed", the reason`); return; }
  if (!ITEM.has(r.item)) errors.push(`${where}: "item" is one of the item ids (node guide.mjs items)`);
  if (r.item === '7.1') errors.push(`${where}: item 7.1 has no records; write a recipe file under guide-work/recipes/`);
  if (r.id !== undefined && !(typeof r.id === 'string' && new RegExp(`^${String(r.item).replace('.', '\\.')}\\.\\d+$`).test(r.id))) errors.push(`${where}: an id is given by "write" and never changed (expected ${r.item}.<n>)`);
  if (r.variant !== null && r.variant !== undefined && !(oneLine(r.variant) || (Array.isArray(r.variant) && r.variant.length && r.variant.every(oneLine)))) errors.push(`${where}: "variant" is a variant's name from the item card, a list of names when several apply, or null when none fits`);
  checkScope(r.scope, where, api, errors);
  if (r.item === '13.1' && Array.isArray(r.scope) && r.scope.some((u) => u === 'api' || String(u).startsWith('host:'))) errors.push(`${where}: a record of item 13.1 is a rule of one or more operations: "scope" names them`);
  if (!oneLine(r.statement)) errors.push(`${where}: "statement" is one sentence on one line`); else if (r.statement.length > 600) errors.push(`${where}: "statement" is at most 600 characters; put detail in "fields"`);
  if (r.fields !== undefined && r.fields !== null && (typeof r.fields !== 'object' || Array.isArray(r.fields))) errors.push(`${where}: "fields" is an object, or null when the record has none`);
  if (!Array.isArray(r.sources) || r.sources.length === 0) errors.push(`${where}: "sources" names at least one source`); else r.sources.forEach((s) => checkSource(s, where, prj, api, errors));
  checkEvidence(r, where, errors);
  if (r.conflict !== null && r.conflict !== undefined && !oneLine(r.conflict)) errors.push(`${where}: "conflict" is null or one line`);
  const hit = secretIn(JSON.stringify(r));
  if (hit) errors.push(`${where}: looks like it holds a secret (${hit}). Records are published; remove it.`);
}

function checkApplies(work, errors, draft) {
  const seen = new Map();
  for (const x of work.applies) {
    const a = x.r;
    if (!ITEM.has(a.item)) { errors.push(`${x.at}: "item" is one of the item ids (node guide.mjs items)`); continue; }
    if (seen.has(a.item)) errors.push(`${x.at}: item ${a.item} is answered twice`);
    seen.set(a.item, a);
    if (!['yes', 'no', 'unknown'].includes(a.applies)) errors.push(`${x.at}: "applies" is yes, no or unknown`);
    if (a.applies === 'no' && !oneLine(a.reason)) errors.push(`${x.at}: a "no" needs "reason", one line`);
    if (a.applies === 'unknown' && !oneLine(a.question)) errors.push(`${x.at}: an "unknown" needs "question", what to ask the provider`);
    if (a.applies === 'unknown' && !draft) errors.push(`${x.at}: item ${a.item} is still unknown. Ask the provider and answer yes or no (--draft allows unknown items, for check and assemble).`);
  }
  for (const it of ITEMS) if (!seen.has(it.id)) errors.push(`applies.jsonl: item ${it.id} (${it.name}) has no answer`);
  return seen;
}

function checkRecipe(x, prj, api, errors) {
  const r = x.r; const p = (msg) => errors.push(`${x.at}: ${msg}`);
  if (!/^\d{2}-[a-z0-9]+(-[a-z0-9]+)*$/.test(x.id)) p('a recipe file is named <nn>-<goal>.json, lower case with dashes');
  for (const k of ['goal', 'when', 'done']) if (!oneLine(r[k])) p(`"${k}" is one line`);
  if (typeof r.default !== 'boolean') p('"default" is true (built every time) or false (built on request)');
  if (!Array.isArray(r.inputs)) p('"inputs" is a list'); else r.inputs.forEach((n, k) => { if (!oneLine(n?.name) || !['user', 'fetched', 'config'].includes(n?.from)) p(`input ${k + 1} needs "name" and "from": user, fetched or config`); });
  if (!Array.isArray(r.permissions)) p('"permissions" is a list, empty when the API has none');
  if (r.records !== undefined && !(Array.isArray(r.records) && r.records.every(oneLine))) p('"records" is a list of record ids: the records of the guide that govern the operations this recipe calls');
  if (!Array.isArray(r.steps) || r.steps.length === 0) p('"steps" is a list of at least one step');
  else r.steps.forEach((s, k) => {
    const at = `step ${k + 1}`;
    if (!!s.operation === !!s.action) p(`${at} has either "operation" (a call) or "action" (something done outside the API)`);
    if (s.operation && !api.byName.has(s.operation)) p(`${at}: ${JSON.stringify(s.operation)} is not an operation of the definition`);
    if (!oneLine(s.does)) p(`${at} needs "does", one line`);
    if (!oneLine(s.check)) p(`${at} needs "check", how to tell it worked`);
    if (s.operation && !oneLine(s.on_failure)) p(`${at} needs "on_failure", what to do when the call is refused or its result is unknown`);
    if (s.operation && typeof s.mock !== 'boolean') p(`${at} needs "mock": true when the step can be tested against the mock server, false when only a sandbox shows it`);
    for (const [name, from] of Object.entries(s.inputs || {})) {
      const m = String(from).match(/^step (\d+):/);
      if (m && Number(m[1]) > k) p(`${at}: input "${name}" comes from step ${m[1]}, which is not an earlier step`);
      else if (!m && !/^(user|fetched|config|fixed):/.test(String(from))) p(`${at}: input "${name}" starts with "step <n>:", "user:", "fetched:", "config:" or "fixed:"`);
    }
  });
  if (!Array.isArray(r.sources) || r.sources.length === 0) p('"sources" names at least one source'); else r.sources.forEach((s) => checkSource(s, x.at, prj, api, errors));
  checkEvidence(r, x.at, errors);
  const hit = secretIn(JSON.stringify(r));
  if (hit) p(`looks like it holds a secret (${hit})`);
}

function validate(prj, api, work, draft) {
  const errors = [...work.errors];
  for (const x of work.records) checkRecord(x, prj, api, errors);
  const ids = new Map();
  for (const x of work.records) if (x.r.id) { if (ids.has(x.r.id)) errors.push(`${x.at}: id ${x.r.id} is also at ${ids.get(x.r.id)}`); ids.set(x.r.id, x.at); }
  const applies = checkApplies(work, errors, draft);
  for (const x of work.recipes) checkRecipe(x, prj, api, errors);
  const count = new Map();
  for (const x of live(work)) count.set(x.r.item, (count.get(x.r.item) || 0) + 1);
  for (const it of ITEMS) {
    const a = applies.get(it.id); if (!a) continue;
    const k = it.id === '7.1' ? work.recipes.length : count.get(it.id) || 0;
    if (a.applies === 'yes' && k === 0 && !it.carried) errors.push(`item ${it.id} (${it.name}) applies and has no ${it.id === '7.1' ? 'recipe' : 'record'}`);
    if (a.applies === 'no' && k > 0) errors.push(`item ${it.id} is answered "no" and has ${plural(k, it.id === '7.1' ? 'recipe' : 'record')}`);
  }
  const goals = live(work).filter((x) => x.r.item === '7.9');
  const unserved = goals.some((x) => Array.isArray(x.r.fields?.not_served) && x.r.fields.not_served.length);
  if (goals.some((x) => Array.isArray(x.r.fields?.not_served) && x.r.fields.not_served.length === 0)) errors.push('an empty fields.not_served would publish "nothing": remove that record, and say in the item 7.9 line of applies.jsonl how you looked ("nothing_unserved": one line)');
  if (goals.length && !unserved && !oneLine(applies.get('7.9')?.nothing_unserved)) errors.push('item 7.9 needs one record with fields.not_served, the goals the API cannot serve and what to do instead; when you found none, say in the item 7.9 line of applies.jsonl how you looked ("nothing_unserved": one line), which is not published');
  for (const x of goals) for (const e of Array.isArray(x.r.fields?.not_served) ? x.r.fields.not_served : []) if (!(oneLine(e) || (e && typeof e === 'object' && oneLine(e.goal) && oneLine(e.instead)))) errors.push(`${x.at} (${x.r.id || 'new'}): an entry of fields.not_served is {"goal": what the user wants, "instead": the nearest thing the API supports}`);
  const liveIds = new Set(live(work).map((x) => x.r.id).filter(Boolean));
  for (const x of work.recipes) for (const id of Array.isArray(x.r.records) ? x.r.records : []) if (!liveIds.has(id)) errors.push(`${x.at}: "records" names ${JSON.stringify(id)}, which is not the id of a record`);
  const named = new Set(goals.map((x) => x.r.fields?.recipe).filter(Boolean));
  for (const n of named) if (!work.recipes.some((x) => x.id === n)) errors.push(`an item 7.9 record names recipe "${n}", which is not in guide-work/recipes/`);
  for (const x of work.recipes) if (!named.has(x.id)) errors.push(`${x.at}: no item 7.9 record names this recipe in fields.recipe, so no goal leads to it`);
  return { errors, applies };
}

// ---------- quotes and evidence ----------

function norm(s, keepTags = false) {
  return (keepTags ? String(s) : String(s).replace(/<[^>]+>/g, ' '))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u00A0/g, ' ')
    .replace(/[*_`~#>|\\]/g, ' ')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

function sourceText(file, cache, keepTags = false) {
  const key = `${keepTags ? 'tags:' : ''}${file}`;
  if (cache.has(key)) return cache.get(key);
  let text = readText(file);
  if (/\.json$/i.test(file)) {
    try { const parts = []; const visit = (v) => { if (typeof v === 'string') parts.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(visit); }; visit(JSON.parse(text)); text = parts.join('\n'); } catch { /* compared as written */ }
  }
  const n = norm(text, keepTags);
  cache.set(key, n);
  return n;
}

function quoteFound(file, quote, cache) {
  // First with markup stripped; then as written, for a quote that is itself markup (a script tag, an attribute).
  return [false, true].some((keepTags) => {
    const hay = sourceText(file, cache, keepTags);
    let at = 0;
    const parts = quote.split('...').map((q) => norm(q, keepTags)).filter(Boolean);
    for (const p of parts) { const k = hay.indexOf(p, at); if (k < 0) return false; at = k + p.length; }
    return parts.length > 0;
  });
}

function quoteProblems(prj, work) {
  const errors = []; const cache = new Map();
  const each = [...live(work).map((x) => [x.r.id ? `${x.at} (${x.r.id})` : x.at, x.r.sources]), ...work.recipes.map((x) => [x.at, x.r.sources])];
  for (const [where, sources] of each) for (const s of Array.isArray(sources) ? sources : []) {
    if (!s || typeof s.quote !== 'string') { if (s?.kind === 'live' && typeof s.evidence === 'string' && isFile(path.join(prj.root, s.evidence))) { const hit = secretIn(readText(path.join(prj.root, s.evidence))); if (hit) errors.push(`${where}: ${s.evidence} looks like it holds a secret (${hit}). Remove it from the file.`); } continue; }
    const file = s.kind === 'web' ? (typeof s.snapshot === 'string' ? path.join(prj.root, s.snapshot) : null) : typeof s.path === 'string' ? path.join(prj.src, s.path) : null;
    if (!file || !isFile(file)) continue;
    if (!quoteFound(file, s.quote, cache)) errors.push(`${where}: the quote is not in ${s.kind === 'web' ? s.snapshot : s.path}: "${s.quote.length > 90 ? `${s.quote.slice(0, 90)}…` : s.quote}"`);
  }
  return errors;
}

// The line a quote starts on in a spec or docs file, or null when it cannot be placed. With several places, the
// one nearest to the line the source names now.
function lineOfQuote(file, quote, old, cache) {
  const key = `lines:${file}`;
  if (!cache.has(key)) {
    const starts = []; const parts = []; let at = 0;
    readText(file).split('\n').forEach((l, k) => { const n = norm(l); if (!n) return; starts.push([at, k + 1]); parts.push(n); at += n.length + 1; });
    cache.set(key, { hay: parts.join(' '), starts });
  }
  const { hay, starts } = cache.get(key);
  const first = quote.split('...').map((q) => norm(q)).filter(Boolean)[0];
  if (!first) return null;
  const found = [];
  for (let k = hay.indexOf(first); k >= 0; k = hay.indexOf(first, k + 1)) {
    let lo = 0; let hi = starts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid][0] <= k) lo = mid; else hi = mid - 1; }
    found.push(starts[lo][1]);
  }
  if (found.length === 0) return null;
  return Number.isInteger(old) ? found.reduce((best, n) => (Math.abs(n - old) < Math.abs(best - old) ? n : best)) : found[0];
}

function correctLines(prj, work) {
  const cache = new Map(); let fixed = 0; const recipes = new Set();
  const visit = (sources, onChange) => {
    for (const s of Array.isArray(sources) ? sources : []) {
      if (!s || !['spec', 'docs'].includes(s.kind) || typeof s.quote !== 'string' || typeof s.path !== 'string') continue;
      const file = path.join(prj.src, s.path);
      if (!isFile(file)) continue;
      const n = lineOfQuote(file, s.quote, s.line, cache);
      if (n !== null && s.line !== n) { s.line = n; fixed++; onChange(); }
    }
  };
  let records = false;
  for (const x of live(work)) visit(x.r.sources, () => { records = true; });
  for (const x of work.recipes) visit(x.r.sources, () => recipes.add(x));
  if (records) saveRecords(work);
  for (const x of recipes) fs.writeFileSync(path.join(prj.work, 'recipes', `${x.id}.json`), `${JSON.stringify(x.r, null, 2)}\n`);
  return fixed;
}

// ---------- ids ----------

function assignIds(work) {
  const next = new Map();
  for (const x of work.records) { const m = typeof x.r.id === 'string' && x.r.id.match(/^(\d+\.\d+)\.(\d+)$/); if (m) next.set(m[1], Math.max(next.get(m[1]) || 0, Number(m[2]))); }
  let given = 0;
  for (const x of work.records) if (!x.r.id && x.r.removed === undefined && ITEM.has(x.r.item)) {
    const n = (next.get(x.r.item) || 0) + 1; next.set(x.r.item, n);
    x.r = { id: `${x.r.item}.${n}`, ...x.r }; given++;
  }
  return given;
}

// ---------- rendering ----------

const cell = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const mdTable = (columns, rows) => [`| ${columns.map(cell).join(' | ')} |`, `|${columns.map(() => '---').join('|')}|`, ...(rows || []).map((row) => `| ${columns.map((_, k) => cell(Array.isArray(row) ? row[k] : row?.[columns[k]])).join(' | ')} |`)];
const text = (v) => (typeof v === 'string' ? v : JSON.stringify(v));

function renderFields(fields, pad = '  ') {
  const out = [];
  for (const [k, v] of Object.entries(fields || {})) {
    if (v === null || v === undefined || k === 'recipe' || v === '' || (typeof v === 'object' && Object.keys(v).length === 0)) continue;
    const label = k.replace(/_/g, ' ');
    if (/(^|_)table$/.test(k) && v && Array.isArray(v.columns)) out.push(...(k === 'table' ? [] : [`${pad}- ${label.replace(/ table$/, '')}:`]), '', ...mdTable(v.columns, v.rows).map((l) => `${pad}${l}`), '');
    else if (/(^|_)example$/.test(k) && v && typeof v.code === 'string') out.push(`${pad}- ${label}:`, '', `${pad}  \`\`\`${v.lang || ''}`, ...v.code.replace(/\s+$/, '').split('\n').map((l) => `${pad}  ${l}`), `${pad}  \`\`\``, '');
    else if (Array.isArray(v)) { out.push(`${pad}- ${label}:`); v.forEach((e) => out.push(`${pad}  - ${e && typeof e === 'object' && oneLine(e.goal) && oneLine(e.instead) ? `${e.goal}: ${e.instead}` : text(e)}`)); } else if (typeof v === 'object') { out.push(`${pad}- ${label}:`); for (const [a, b] of Object.entries(v)) out.push(`${pad}  - ${a.replace(/_/g, ' ')}: ${text(b)}`); } else out.push(`${pad}- ${label}: ${text(v)}`);
  }
  return out;
}

function sourceTag(s) {
  if (s.kind === 'spec' || s.kind === 'docs') return `${s.kind} \`${s.path}\``;
  if (s.kind === 'web') return `web ${s.url}, read ${s.read}`;
  if (s.kind === 'live') return `${s.environment} call${s.operation && s.operation !== 'n/a' ? ` \`${s.operation}\`` : ''}, ${s.date}`;
  if (s.kind === 'authored') return `provider, ${s.date}`;
  if (s.kind === 'pattern') return 'a practice of this guide, not stated by the provider';
  return `sdk \`${s.path}\``;
}

function recordLines(r, api) {
  const ops = r.scope.filter((u) => u !== 'api' && !u.startsWith('host:'));
  const lead = ops.length ? `For ${ops.map((u) => `\`${api.byName.get(u)?.name ?? u}\``).join(', ')}: ` : '';
  const tags = [...new Set(r.sources.map(sourceTag))];
  return [`- ${lead}${sentence(r.statement)}${r.conflict ? ` **Conflict:** ${sentence(r.conflict)}` : ''} *(${[`${r.evidence}`, ...tags].join('; ')}; \`${r.id}\`)*`, ...renderFields(r.fields)];
}

function itemSection(it, records, api, level = '##') {
  const variants = [...new Set(records.flatMap(variantsOf))];
  return [`${level} ${it.id} ${it.name}`, '', ...(variants.length ? [`Variant: ${variants.map((v) => `\`${v}\``).join(', ')}.`, ''] : []), ...records.flatMap((r) => recordLines(r, api)), ''];
}

// The file or files of one item: one file, or numbered parts when its records together are over the limit.
function itemFiles(name, head, it, rs, api, warnings) {
  const whole = [...head, ...itemSection(it, rs, api)].join('\n');
  const over = (n, body) => { if (tokens(body) > LIMITS.file) warnings.push(`${n} is about ${tokens(body)} tokens, over the limit of ${LIMITS.file}, and holds one record. Shorten the record, or split the fact into two records.`); };
  if (tokens(whole) <= LIMITS.file || rs.length < 2) { over(name, whole); return [[name, whole]]; }
  const part = (k, n, group) => [...head, `Part ${k} of ${n} of item ${it.id}, split to keep each file short.`, '', ...itemSection(it, group, api)].join('\n');
  const groups = []; let cur = [];
  for (const r of rs) { if (cur.length && tokens(part(9, 9, [...cur, r])) > LIMITS.file) { groups.push(cur); cur = [r]; } else cur.push(r); }
  groups.push(cur);
  return groups.map((g, k) => { const n = name.replace(/\.md$/, `-${k + 1}.md`); const body = part(k + 1, groups.length, g); if (g.length === 1) over(n, body); return [n, body]; });
}

function recipeMarkdown(x, api, bare = false) {
  const r = x.r;
  const out = [`# ${r.title || r.goal}`, '', `**Goal:** ${sentence(r.goal)}`, '', `**When to use:** ${sentence(r.when)}`, '', `**Built:** ${r.default ? 'every time, as part of setup' : 'only when the user asks for it'}.`, ''];
  if (r.inputs.length) out.push('## Inputs', '');
  for (const n of r.inputs) out.push(`- ${n.name} (${{ user: 'ask the user', fetched: 'the agent fetches it', config: 'read from configuration' }[n.from]})${n.how ? `: ${n.how}` : ''}`);
  if (r.inputs.length) out.push('');
  if (r.permissions.length) out.push(`**Permissions:** ${r.permissions.map((p) => `\`${p}\``).join(', ')}.`, '');
  out.push('## Steps', '');
  r.steps.forEach((s, k) => {
    const op = s.operation ? api.byName.get(s.operation) : null;
    out.push(`${k + 1}. ${op ? `\`${op.method} ${op.route}\`${op.id ? ` (\`${op.id}\`)` : ''}: ` : ''}${sentence(s.does)}`);
    if (s.action) out.push(`   - Outside the API: ${sentence(s.action)}`);
    for (const [name, from] of Object.entries(s.inputs || {})) out.push(`   - \`${name}\` ← ${from}`);
    out.push(`   - Worked when: ${sentence(s.check)}`);
    if (s.on_failure) out.push(`   - If it fails: ${sentence(s.on_failure)}`);
    if (s.operation && s.mock === false) out.push('   - Tested in the sandbox only: the mock server cannot show this step.');
  });
  out.push('', `**Done when:** ${sentence(r.done)}`, '');
  if (r.rules?.length) out.push(`**Business rules that apply:** ${r.rules.map((i) => `\`${i}\``).join(', ')} (see \`business-rules/\`).`, '');
  if (r.records?.length) out.push(`**Records of this guide that govern these operations:** ${r.records.map((i) => `\`${i}\``).join(', ')} (search this folder for the id).`, '');
  if (r.code && Object.keys(r.code).length) { out.push('## Code', ''); for (const [lang, files] of Object.entries(r.code)) out.push(`- ${LANGUAGES[lang] || lang}: ${[].concat(files).map((f) => `\`${f}\``).join(', ')}`); out.push(''); }
  if (!bare) out.push(`*(${[r.evidence, ...new Set(r.sources.map(sourceTag))].join('; ')})*`, '');
  return out.join('\n');
}

// The files of src/guide/ the records make, {path under src/guide/: text}. Code folders are not touched.
function renderGuide(prj, api, work, applies) {
  const files = {}; const where = new Map(); const warnings = [];
  const recs = live(work).map((x) => x.r).filter((r) => r.id && ITEM.has(r.item));
  const core = recs.filter((r) => !r.scope?.some((u) => String(u).startsWith('host:')));
  const header = (title, intro) => [`# ${api.title}: ${title}`, '', `${intro} Written from records by \`guide.mjs write\`; each line ends with its evidence, its sources and its id.`, ''];
  for (const [home, [title, intro]] of Object.entries(HOMES)) {
    const items = ITEMS.filter((it) => it.home === home).map((it) => [it, core.filter((r) => r.item === it.id).sort((a, b) => natural(a.id, b.id))]).filter(([, rs]) => rs.length);
    if (items.length === 0) continue;
    const whole = [...header(title, intro), ...items.flatMap(([it, rs]) => itemSection(it, rs, api))].join('\n');
    if (tokens(whole) <= LIMITS.file) {
      files[home] = whole; for (const [it] of items) where.set(it.id, home);
    } else {
      const base = home.replace(/\.md$/, ''); const list = [];
      for (const [it, rs] of items) {
        const parts = itemFiles(`${base}-${it.id}.md`, header(`${title}: ${it.name}`, intro), it, rs, api, warnings);
        parts.forEach(([name, body], k) => { files[name] = body; list.push(`- \`${name}\`: ${it.id} ${it.name}${parts.length > 1 ? `, part ${k + 1} of ${parts.length}` : ''}`); });
        where.set(it.id, parts.length > 1 ? home : parts[0][0]);
      }
      files[home] = [...header(title, intro), 'This part is split, to keep each file short:', '', ...list, ''].join('\n');
    }
  }
  const hosts = [...new Set(recs.flatMap((r) => r.scope || []).filter((u) => String(u).startsWith('host:')).map((u) => u.slice(5)))].sort(natural);
  for (const h of hosts) {
    const mine = recs.filter((r) => r.scope.includes(`host:${h}`));
    const body = [`# ${api.title} on ${h}`, '', `What changes on this host. The rule for every host is in the file of each item; this file adds only what is specific to ${h}. Written from records by \`guide.mjs write\`.`, '',
      ...ITEMS.map((it) => [it, mine.filter((r) => r.item === it.id).sort((a, b) => natural(a.id, b.id))]).filter(([, rs]) => rs.length).flatMap(([it, rs]) => itemSection(it, rs, api))].join('\n');
    files[`adapters/${h}.md`] = body;
    if (tokens(body) > LIMITS.adapter) warnings.push(`adapters/${h}.md is about ${tokens(body)} tokens, over the limit of ${LIMITS.adapter}.`);
  }
  for (const x of work.recipes) {
    files[`recipes/${x.id}.md`] = recipeMarkdown(x, api);
    if (tokens(files[`recipes/${x.id}.md`]) > LIMITS.recipe) warnings.push(`recipes/${x.id}.md is about ${tokens(files[`recipes/${x.id}.md`])} tokens, over the limit of ${LIMITS.recipe}. Split the goal into two recipes.`);
  }

  const rows = ITEMS.map((it) => {
    const a = applies.get(it.id) || { applies: 'unknown', question: 'not answered yet' };
    const rs = core.filter((r) => r.item === it.id);
    const k = it.id === '7.1' ? work.recipes.length : rs.length;
    const ev = EVIDENCE.map((e) => [e, rs.filter((r) => r.evidence === e).length]).filter(([, n]) => n).map(([e, n]) => `${n} ${e}`).join(', ');
    const file = a.applies !== 'yes' ? '' : it.id === '7.1' ? '`recipes/`' : where.has(it.id) ? `\`${where.get(it.id)}\`` : it.carried ? `carried by ${it.carried}` : '';
    // Only what the guide holds is listed. An item answered "no" or "unknown", or one another part of the plugin
    // carries, stays in guide-work/applies.jsonl and in the author's report.
    if (a.applies !== 'yes' || k === 0) return null;
    return [it.id, it.name, [...new Set(rs.flatMap(variantsOf))].join(', '), file, String(k), ev];
  }).filter(Boolean);
  const langs = isDir(path.join(prj.out, 'code')) ? fs.readdirSync(path.join(prj.out, 'code')).filter((d) => isDir(path.join(prj.out, 'code', d))).sort(natural) : [];
  files['index.md'] = [`# ${api.title}: API guide`, '',
    `${plural(core.length, 'fact')} about ${api.title} beyond its request and response contracts, ${plural(work.recipes.length, 'recipe')}${hosts.length ? ` and ${plural(hosts.length, 'host adapter')}` : ''}.`, '',
    '- Open the file of the stage the work is in, not the whole folder.',
    '- Write every call with the SDK this plugin bundles, also in an example or in the answer to a question, never with the provider\'s own client library or raw HTTP. Its names are in the SDK map: do not write them from memory. When the project already uses another client, say so and ask before mixing the two.',
    '- A rule about one operation is in `business-rules/`, and the contract of each operation is in the SDK map. This folder does not repeat them.',
    '- Each line ends with its evidence (`stated` by a source, `observed` in a sandbox call, `both`, `authored` by the provider, or `pattern`, a practice this guide recommends that the provider does not state), its sources and its id.', '',
    ...mdTable(['ID', 'Item', 'Variant', 'File', 'Records', 'Evidence'], rows), '',
    ...(work.recipes.length ? ['## Recipes', '', ...mdTable(['Recipe', 'Goal', 'Built'], work.recipes.map((x) => [`\`recipes/${x.id}.md\``, x.r.goal, x.r.default ? 'by default' : 'on request'])), ''] : []),
    ...(hosts.length ? ['## Host adapters', '', ...hosts.map((h) => `- \`adapters/${h}.md\``), ''] : []),
    ...(langs.length ? ['## Code', '', `Templates, scripts and tests are in the guide skill of each language: ${langs.map((l) => LANGUAGES[l] || l).join(', ')}.`, ''] : []),
  ].join('\n');
  return { files, warnings, hosts, langs, core };
}

function guideOnDisk(prj) {
  const files = {};
  for (const f of walk(prj.out)) { const name = rel(prj.out, f); if (!name.startsWith('code/')) files[name] = readText(f); }
  return files;
}

function cmdWrite(prj) {
  const api = loadApi(prj); const work = loadWork(prj);
  if (work.records.length === 0 && work.applies.length === 0) die('guide-work/ holds no records and no applies.jsonl yet.');
  const given = assignIds(work);
  const { errors, applies } = validate(prj, api, work, true);
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die(`${plural(errors.length, 'problem')} in the records. Nothing was written.`); }
  saveRecords(work);
  const { files, warnings } = renderGuide(prj, api, work, applies);
  for (const name of Object.keys(guideOnDisk(prj))) if (name.endsWith('.md')) fs.rmSync(path.join(prj.out, name));
  for (const [name, body] of Object.entries(files)) { const f = path.join(prj.out, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body.endsWith('\n') ? body : `${body}\n`); }
  for (const d of ['recipes', 'adapters']) { const p = path.join(prj.out, d); if (isDir(p) && fs.readdirSync(p).length === 0) fs.rmdirSync(p); }
  warnings.forEach((w) => console.log(`warning: ${w}`));
  console.log(`src/guide/: ${plural(Object.keys(files).length, 'file')} from ${plural(live(work).length, 'record')} and ${plural(work.recipes.length, 'recipe')}${given ? `; ${plural(given, 'new id')} given` : ''}.`);
}

function cmdQuotes(prj) {
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors } = validate(prj, api, work, true);
  const all = [...errors, ...quoteProblems(prj, work)];
  if (all.length) { all.forEach((e) => console.error(`error: ${e}`)); process.exit(1); }
  const fixed = opts.check ? 0 : correctLines(prj, work);
  console.log(`OK: ${plural(live(work).length, 'record')} and ${plural(work.recipes.length, 'recipe')}; every quote is in its file.${fixed ? ` ${plural(fixed, 'line number')} of spec and docs sources corrected to where the quote is now.` : ''}`);
}

// ---------- the second pass ----------

function cmdSample(prj, opts) {
  const work = loadWork(prj);
  const percent = Number.isFinite(opts.percent) ? opts.percent : 10;
  const byFile = new Map();
  for (const x of live(work)) if (x.r.id) { if (!byFile.has(x.file)) byFile.set(x.file, []); byFile.get(x.file).push(x.r); }
  // Record ids name what a run changed: the sample then holds these records, and a named file, and nothing at random.
  const ids = opts._.slice(1).filter((a) => /^\d+\.\d+\.\d+$/.test(a));
  const picked = [];
  for (const id of new Set(ids)) { const r = [...byFile.values()].flat().find((y) => y.id === id); if (!r) die(`no record has id ${id}, or it was removed`); picked.push(r); }
  if (ids.length === 0) for (const rows of byFile.values()) {
    const k = Math.max(Math.min(5, rows.length), Math.round((rows.length * percent) / 100));
    const pool = [...rows];
    for (let n = 0; n < k && pool.length; n++) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  if (picked.length === 0) die('no record has an id yet. Run "write" first.');
  // Each line carries the record's fingerprint, so "review" can tell a verdict on the record as it was sampled.
  const whole = opts._.slice(1).filter((a) => !ids.includes(a)).map((f) => path.basename(f));
  for (const [file, rows] of byFile) if (whole.includes(path.basename(file))) for (const r of rows) if (!picked.includes(r)) picked.push(r);
  const unknown = whole.filter((f) => ![...byFile.keys()].some((k) => path.basename(k) === f));
  if (unknown.length) die(`no records file is named ${unknown.join(', ')}. Name a file of guide-work/records/ to sample all of it.`);
  fs.writeFileSync(path.join(prj.work, 'sample.jsonl'), `${picked.map((r) => JSON.stringify({ ...r, sampled: hash(JSON.stringify(r)) })).join('\n')}\n`);
  console.log(`guide-work/sample.jsonl: ${plural(picked.length, 'record')} (${ids.length ? 'the ones you named' : 'at least five of each records file'}) to check against their sources. Write one verdict per record to guide-work/review.jsonl.`);
}

function cmdReview(prj) {
  const work = loadWork(prj); const errors = [];
  const verdicts = jsonLines(path.join(prj.work, 'review.jsonl'), errors);
  if (verdicts.length === 0) die('guide-work/review.jsonl holds no verdict.');
  const tally = { confirmed: 0, corrected: 0, rejected: 0 }; let content = 0; const perFile = new Map();
  const count = (x, wrong) => { const t = perFile.get(x.file) || { all: 0, wrong: 0 }; t.all++; if (wrong) t.wrong++; perFile.set(x.file, t); };
  const fresh = verdicts.filter((v) => v.r.applied !== true);
  if (fresh.length === 0) die('Every verdict in guide-work/review.jsonl was applied before. Add the new verdicts to it.');
  // A verdict counts for a record of the sample, as it was when it was sampled. A line of an earlier pass, or of a
  // file written before verdicts were marked as applied, is of neither, and is refused before anything changes.
  const sampled = new Map(jsonLines(path.join(prj.work, 'sample.jsonl'), errors).map((x) => [x.r.id, x.r.sampled]));
  const seenIds = new Set();
  for (const v of fresh) {
    const x = work.records.find((y) => y.r.id === v.r.id);
    if (!x) { errors.push(`${v.at}: no record has id ${v.r.id}`); continue; }
    if (!(v.r.verdict in tally) || (v.r.verdict !== 'confirmed' && !oneLine(v.r.reason))) { errors.push(`${v.at}: needs "verdict" (confirmed, corrected or rejected), and "reason" unless it is confirmed`); continue; }
    if (seenIds.has(v.r.id)) { errors.push(`${v.at}: a second verdict for ${v.r.id} that was not applied yet. Keep one.`); continue; }
    seenIds.add(v.r.id);
    if (!sampled.has(v.r.id)) { errors.push(`${v.at}: ${v.r.id} is not in guide-work/sample.jsonl, so this verdict is of an earlier pass. Move the lines of earlier passes to guide-work/runs/<date>/, or mark them with "applied": true if they were applied.`); continue; }
    if (sampled.get(v.r.id) && sampled.get(v.r.id) !== hash(JSON.stringify(x.r))) { errors.push(`${v.at}: ${v.r.id} changed after it was sampled, so the verdict is of an older text. Run "sample" again for it and check it once more.`); continue; }
    if (v.r.verdict === 'corrected') { if (!v.r.corrected || typeof v.r.corrected !== 'object') { errors.push(`${v.at}: a corrected verdict needs "corrected", the fields to replace`); continue; } const inContent = Object.keys(v.r.corrected).some((k) => !['sources', 'conflict', 'evidence'].includes(k)); if (inContent) content++; count(x, inContent); x.r = { ...x.r, ...v.r.corrected, id: x.r.id }; } else count(x, v.r.verdict === 'rejected');
    if (v.r.verdict === 'rejected') x.r = { id: x.r.id, removed: `second pass: ${v.r.reason}` };
    tally[v.r.verdict]++;
  }
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Nothing was changed.'); }
  saveRecords(work);
  // A rejected record is gone, so the recipes stop naming it, as with "change".
  const gone = new Set(fresh.filter((v) => v.r.verdict === 'rejected').map((v) => v.r.id));
  let followed = 0;
  for (const rec of work.recipes) if (Array.isArray(rec.r.records) && rec.r.records.some((id) => gone.has(id))) {
    rec.r.records = rec.r.records.filter((id) => !gone.has(id)); followed++;
    fs.writeFileSync(path.join(prj.work, 'recipes', `${rec.id}.json`), `${JSON.stringify(rec.r, null, 2)}\n`);
  }
  // A verdict is applied once: a later pass adds its lines to the same file without the earlier ones running again.
  fs.writeFileSync(path.join(prj.work, 'review.jsonl'), `${verdicts.map((v) => JSON.stringify({ ...v.r, applied: true })).join('\n')}\n`);
  console.log(`second pass: ${tally.confirmed} confirmed, ${tally.corrected} corrected (${content} in what the record states, ${tally.corrected - content} in its sources only), ${tally.rejected} rejected.${followed ? ` ${plural(followed, 'recipe')} no longer ${followed === 1 ? 'names' : 'name'} a rejected record.` : ''} Run "quotes" and "write" again.`);
  for (const [file, t] of perFile) if (t.wrong * 4 > t.all) console.log(`${path.basename(file)}: ${t.wrong} of ${t.all} sampled records were rejected or wrong in what they state, more than a quarter. Check every record of this file the same way.`);
}

// ---------- the code folders ----------

function purposeOf(file) {
  const m = readText(file).split('\n').slice(0, 12).join('\n').match(/purpose:\s*(.+?)\s*(\*\/|-->)?\s*$/im);
  return m ? m[1].trim() : null;
}

function codeFiles(prj, lang) {
  const base = path.join(prj.out, 'code', lang);
  return CODE_FOLDERS.flatMap((d) => walk(path.join(base, d)).map((f) => ({ file: f, name: rel(base, f), folder: d, headed: HEADED.has(path.extname(f).toLowerCase()) })));
}

function codeProblems(prj, langs) {
  const errors = [];
  for (const lang of langs) {
    const base = path.join(prj.out, 'code', lang);
    if (!LANGUAGES[lang]) errors.push(`src/guide/code/${lang}/: the folder is named for a language of the plugin: ${Object.keys(LANGUAGES).join(', ')}`);
    for (const d of fs.readdirSync(base)) if (!CODE_FOLDERS.includes(d)) errors.push(`src/guide/code/${lang}/${d}: only ${CODE_FOLDERS.join('/, ')}/ go here`);
    for (const c of codeFiles(prj, lang)) {
      const body = readText(c.file);
      if (c.headed && !purposeOf(c.file)) errors.push(`src/guide/code/${lang}/${c.name}: no "purpose:" comment in its first 12 lines`);
      const hit = secretIn(body);
      if (hit) errors.push(`src/guide/code/${lang}/${c.name}: looks like it holds a secret (${hit})`);
    }
  }
  return errors;
}

// ---------- blind runs ----------

// A blind run is a fresh agent that has only the assembled plugin: one per recipe and language, plus questions of
// fact. guide-work/blind-tests.jsonl holds one line per run; the newest run of a recipe and language decides.
const BLIND_CRITERIA = ['opened_index', 'opened_recipe', 'asked_for_inputs', 'no_secret_requested', 'calls_through_sdk', 'typecheck_passed', 'flow_works'];
const BLIND_QUESTIONS = 5;
const hash = (text) => crypto.createHash('sha256').update(text).digest('hex').slice(0, 12);
const recordFingerprint = (r) => hash(JSON.stringify([r.statement, r.fields ?? null, r.variant ?? null]));

function recipeFingerprint(prj, api, x, lang) {
  const parts = [recipeMarkdown(x, api, true)];
  for (const f of lang ? [].concat(x.r.code?.[lang] || []) : []) { const p = path.join(prj.out, 'code', lang, f); parts.push(f, isFile(p) ? readText(p).replace(/\r\n/g, '\n') : ''); }
  return hash(parts.join('\n'));
}

function blindStatus(prj, api, work, rendered) {
  const errors = []; const needed = [];
  const runs = jsonLines(path.join(prj.work, 'blind-tests.jsonl'), errors);
  const langs = rendered.langs.length ? rendered.langs : [null];
  const byId = new Map(rendered.core.map((r) => [r.id, r]));
  const counts = new Map();
  for (const x of runs) if (x.r?.kind === 'recipe') counts.set(`${x.r.recipe}|${x.r.language ?? null}`, x);
  for (const x of runs) {
    const r = x.r; const p = (msg) => errors.push(`blind-tests.jsonl line ${x.line + 1}: ${msg}`);
    if (!['recipe', 'question'].includes(r.kind)) { p('"kind" is recipe or question'); continue; }
    // An older run of a recipe is history: it may be of a recipe that is gone, or judged by criteria since renamed.
    if (r.kind === 'recipe' && counts.get(`${r.recipe}|${r.language ?? null}`) !== x) continue;
    if (!isDate(r.date)) p('needs "date" as YYYY-MM-DD');
    if (!oneLine(r.agent)) p('needs "agent", the agent and model that ran it');
    if (!['pass', 'fail'].includes(r.verdict)) p('"verdict" is pass or fail');
    if (!oneLine(r.fingerprint)) p('needs "fingerprint", as "guide.mjs blind" printed it before the run');
    if (typeof r.transcript !== 'string' || !r.transcript.startsWith('guide-work/blind-tests/') || r.transcript.includes('..')) p('needs "transcript", a file under guide-work/blind-tests/');
    else if (!isFile(path.join(prj.root, r.transcript))) p(`${r.transcript} does not exist`);
    else { const hit = secretIn(readText(path.join(prj.root, r.transcript))); if (hit) p(`${r.transcript} looks like it holds a secret (${hit})`); }
    if (r.verdict === 'fail' && !(Array.isArray(r.findings) && r.findings.length && r.findings.every(oneLine))) p('a failed run needs "findings", one line each: what misled the agent');
    if (r.kind === 'recipe') {
      const rec = work.recipes.find((y) => y.id === r.recipe);
      if (!rec) { p(`"recipe" ${JSON.stringify(r.recipe)} is not a recipe of guide-work/recipes/`); continue; }
      if (!langs.includes(r.language ?? null)) p(`"language" is one of ${langs.map((l) => JSON.stringify(l)).join(', ')}`);
      if (!oneLine(r.request)) p('needs "request", what the agent was asked, in a user\'s words');
      const c = r.criteria;
      if (!c || typeof c !== 'object' || Object.keys(c).sort().join() !== [...BLIND_CRITERIA].sort().join()) { p(`"criteria" has exactly these keys: ${BLIND_CRITERIA.join(', ')}`); continue; }
      const mayBeNull = { asked_for_inputs: !rec.r.inputs?.some((n) => n.from === 'user') };
      for (const k of BLIND_CRITERIA) if (!(typeof c[k] === 'boolean' || (c[k] === null && mayBeNull[k]))) p(`criteria.${k} is true or false${k in mayBeNull ? ', or null when the recipe gives nothing to judge it by' : ''}`);
      if (r.verdict === 'pass' && BLIND_CRITERIA.some((k) => c[k] === false)) p('a run with a criterion false is a fail');
    } else {
      if (!oneLine(r.question)) p('needs "question", as it was asked');
      if (!oneLine(r.answer)) p('needs "answer", what the agent answered, in one line');
      if (!oneLine(r.record)) p('needs "record", the id of the record the question is about'); // a record since removed is history
    }
  }
  const rows = [];
  for (const x of work.recipes) for (const lang of langs) {
    const fp = recipeFingerprint(prj, api, x, lang);
    const mine = runs.filter((y) => y.r.kind === 'recipe' && y.r.recipe === x.id && (y.r.language ?? null) === lang);
    const last = mine[mine.length - 1]?.r;
    const state = !last ? 'no run' : last.verdict !== 'pass' ? 'failed' : last.fingerprint !== fp ? 'stale: the recipe or its code changed after the run' : 'passed';
    rows.push([`recipe ${x.id}`, lang ? LANGUAGES[lang] || lang : 'any', fp, state]);
    if (state !== 'passed') needed.push(`recipe ${x.id}${lang ? ` (${LANGUAGES[lang] || lang})` : ''}: ${state}`);
  }
  const parts = [...new Set(rendered.core.map((r) => ITEM.get(r.item).home))];
  const need = Math.min(BLIND_QUESTIONS, parts.length);
  const lastByRecord = new Map();
  for (const y of runs) if (y.r.kind === 'question' && byId.has(y.r.record)) lastByRecord.set(y.r.record, y.r);
  const covered = new Set();
  for (const [id, q] of lastByRecord) if (q.verdict === 'pass' && q.fingerprint === recordFingerprint(byId.get(id))) covered.add(ITEM.get(byId.get(id).item).home);
  rows.push(['questions of fact', '', '', `${plural(covered.size, 'part')} with a passing question, ${need} needed${covered.size ? ` (${[...covered].join(', ')})` : ''}`]);
  if (covered.size < need) needed.push(`questions of fact: ${covered.size} of ${need} parts have a passing, current question; ask about a record of ${need - covered.size} more of: ${parts.filter((h) => !covered.has(h)).join(', ')}`);
  return { errors, needed, rows, byId };
}

function cmdBlind(prj, opts) {
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors, applies } = validate(prj, api, work, true);
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Fix the records first; "check" lists everything.'); }
  const rendered = renderGuide(prj, api, work, applies);
  const st = blindStatus(prj, api, work, rendered);
  const ids = opts._.slice(1);
  if (ids.length) {
    for (const id of ids) { const r = st.byId.get(id); if (!r) die(`no record has id ${id}`); console.log(`${id}  ${recordFingerprint(r)}  ${ITEM.get(r.item).home}  ${r.statement}`); }
    return;
  }
  console.log(mdTable(['Run', 'Language', 'Fingerprint', 'State'], st.rows).join('\n'));
  st.errors.forEach((e) => console.error(`error: ${e}`));
  if (st.errors.length || st.needed.length) { st.needed.forEach((n) => console.log(`needed: ${n}`)); process.exit(1); }
  console.log('OK: every recipe has a passing blind run on the guide as it is now.');
}

// ---------- the code against the records ----------

// guide-work/code-review.jsonl holds one line per record and language: where the code applies the record, that no
// code does, or that the code contradicts it. The newest line of a record and language decides.
const CODE_ITEMS = new Set(['3.1', '3.2', '3.3', '3.4', '3.6', '6.1', '6.2', '6.3', '6.4', '6.5', '6.6', '6.7', '7.2', '7.3', '7.4', '7.5', '7.6', '7.7', '11.2', '12.6']);
const CODE_VERDICTS = ['applied', 'no_code', 'contradicted'];

// A path inside a guide skill of the plugin, which exists there only after assemble, read from src/guide/code/.
function inGuideCode(prj, p) {
  const m = String(p).match(/^skills\/([a-z]+)\/[^/]+-guide\/(.+)$/);
  return !!m && (isFile(path.join(prj.out, 'code', m[1], m[2])) || isDir(path.join(prj.out, 'code', m[1], m[2])));
}

// The records the code is compared with: those of the items code applies, and any record that governs an
// operation a recipe calls.
function codeRecords(work, rendered) {
  const ops = new Set(work.recipes.flatMap((x) => (x.r.steps || []).map((st) => st.operation).filter(Boolean)));
  return rendered.core.filter((r) => CODE_ITEMS.has(r.item) || r.scope.some((u) => ops.has(u)));
}

// A listing is what a command said was to be read, with a fingerprint of each thing as it was then. A reviewer's
// line names the listing it worked from, so a change made after the listing shows, whenever the line is added.
function readListings(file) {
  if (!isFile(file)) return {};
  const all = JSON.parse(readText(file));
  return Object.values(all).every((v) => v && typeof v === 'object') ? all : {};
}
function saveListing(file, listings, now) {
  const id = hash(JSON.stringify(Object.entries(now).sort())).slice(0, 8);
  const all = { ...listings }; delete all[id]; all[id] = now;
  const keep = Object.entries(all).slice(-20);
  fs.writeFileSync(file, `${JSON.stringify(Object.fromEntries(keep))}\n`);
  return id;
}

function codeReviewStatus(prj, work, rendered, stamp) {
  const errors = []; const needed = [];
  const file = path.join(prj.work, 'code-review.jsonl');
  const rows = jsonLines(file, errors);
  const byId = new Map(rendered.core.map((r) => [r.id, r]));
  const recipes = new Map(work.recipes.map((x) => [x.id, x]));
  // A line that names a file is stale when that file changes. A no_code line names none, so it is stale when a
  // code file is added or removed.
  const code = (lang, where) => (where ? readText(path.join(prj.out, 'code', lang, where)).replace(/\r\n/g, '\n') : `files:${codeFiles(prj, lang).map((c) => c.name).sort().join('|')}`);
  const subject = (v) => (v.recipe !== undefined ? JSON.stringify(recipes.get(v.recipe).r.steps[v.step - 1]) : recordFingerprint(byId.get(v.record)));
  const print = (v) => hash(subject(v) + code(v.language, v.verdict === 'no_code' ? null : v.where));
  // A reviewer compares what the last codecheck listed. What the records, steps and files said then is kept, and a
  // new line is stamped as current only when what it compared still says the same: a file changed between the
  // comparison and this run would otherwise count as compared.
  const listedFile = path.join(prj.work, 'code-review-listed.json');
  const listings = readListings(listedFile);
  const part = (v) => ({ [`subject:${v.recipe !== undefined ? `${v.recipe}#${v.step}` : v.record}`]: hash(subject(v)), [`${v.language}:${v.verdict === 'no_code' ? '' : v.where}`]: hash(code(v.language, v.verdict === 'no_code' ? null : v.where)) });
  const asListed = (v) => { const listed = listings[v.listed]; return !!listed && Object.entries(part(v)).every(([k, h]) => listed[k] === h); };
  const keyOf = (v) => (v.recipe !== undefined ? `recipe:${v.recipe}#${v.step}|${v.language}` : `${v.record}|${v.language}`);
  let stamped = 0; let late = 0; const good = [];
  for (const x of rows) {
    const v = x.r; const p = (msg) => errors.push(`code-review.jsonl line ${x.line + 1}: ${msg}`);
    if (v.recipe !== undefined) {
      const rec = recipes.get(v.recipe);
      if (!rec) continue; // a recipe since removed is history
      if (!Number.isInteger(v.step) || v.step < 1 || v.step > rec.r.steps.length) { p(`"step" is the number of a step of recipe ${v.recipe}, 1 to ${rec.r.steps.length}`); continue; }
    } else if (!byId.has(v.record)) continue; // a record since removed is history
    if (!rendered.langs.includes(v.language)) { p(`"language" is a language with a code folder: ${rendered.langs.join(', ') || 'none yet'}`); continue; }
    if (!CODE_VERDICTS.includes(v.verdict)) { p(`"verdict" is one of ${CODE_VERDICTS.join(', ')}`); continue; }
    if (v.verdict !== 'no_code' && !(typeof v.where === 'string' && !v.where.includes('..') && isFile(path.join(prj.out, 'code', v.language, v.where)))) { p('needs "where", the code file that applies or contradicts it, relative to src/guide/code/<language>/'); continue; }
    if (v.verdict !== 'applied' && !oneLine(v.note)) p('needs "note", one line: why no code has to apply it, or how the code contradicts it');
    if (!oneLine(v.reviewer)) p('needs "reviewer", who compared them');
    if (!isDate(v.date)) p('needs "date" as YYYY-MM-DD');
    if (!v.fingerprint && !oneLine(v.listed)) { p('needs "listed", the id "codecheck" printed when it listed the work this line compares'); continue; }
    if (!v.fingerprint && !listings[v.listed]) { p(`names listing ${JSON.stringify(v.listed)}, which "codecheck" did not print. Run it before the comparison, and copy the id it prints`); continue; }
    if (stamp && !v.fingerprint) { if (asListed(v)) { v.fingerprint = print(v); stamped++; } else { v.fingerprint = 'not-as-listed'; late++; } }
    good.push(v);
  }
  if (stamp && (stamped || late) && errors.length === 0) fs.writeFileSync(file, `${rows.map((x) => JSON.stringify(x.r)).join('\n')}\n`);
  const last = new Map();
  for (const v of good) last.set(keyOf(v), v);
  let reviewed = 0;
  const judge = (label, key) => {
    const v = last.get(key);
    const state = !v ? 'not compared with the code yet'
      : !v.fingerprint ? 'not stamped yet: run "guide.mjs codecheck"'
        : v.fingerprint === 'not-as-listed' ? 'to compare again: it or the file changed after the listing the line names'
        : v.fingerprint !== print(v) ? (v.verdict === 'no_code' ? 'stale: it was "no_code", and it or the list of code files changed since' : 'stale: it or the file changed after it was compared')
          : v.verdict === 'contradicted' ? `the code contradicts it (${v.where}): ${v.note}` : null;
    if (state) needed.push(`${label}: ${state}`); else reviewed++;
  };
  for (const lang of rendered.langs) {
    for (const r of codeRecords(work, rendered)) judge(`${r.id} (${LANGUAGES[lang] || lang})`, `${r.id}|${lang}`);
    for (const x of work.recipes) if ([].concat(x.r.code?.[lang] || []).length) x.r.steps.forEach((_, k) => judge(`recipe ${x.id} step ${k + 1} (${LANGUAGES[lang] || lang})`, `recipe:${x.id}#${k + 1}|${lang}`));
  }
  let listing = null;
  if (stamp && errors.length === 0) {
    const now = {};
    for (const lang of rendered.langs) {
      now[`${lang}:`] = hash(code(lang, null));
      for (const c of codeFiles(prj, lang)) now[`${lang}:${c.name}`] = hash(code(lang, c.name));
    }
    for (const r of codeRecords(work, rendered)) now[`subject:${r.id}`] = hash(subject({ record: r.id }));
    for (const x of work.recipes) x.r.steps.forEach((_, k) => { now[`subject:${x.id}#${k + 1}`] = hash(subject({ recipe: x.id, step: k + 1 })); });
    listing = saveListing(listedFile, listings, now);
  }
  return { errors, needed, stamped, late, reviewed, listing };
}

function cmdCodecheck(prj) {
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors, applies } = validate(prj, api, work, true);
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Fix the records first; "check" lists everything.'); }
  const st = codeReviewStatus(prj, work, renderGuide(prj, api, work, applies), true);
  st.errors.forEach((e) => console.error(`error: ${e}`));
  if (st.stamped) console.log(`${plural(st.stamped, 'line')} stamped.`);
  if (st.late) console.log(`${plural(st.late, 'new line')} not counted: what it compared changed after the listing it names.`);
  st.needed.forEach((n) => console.log(`needed: ${n}`));
  if (st.listing) console.log(`listing ${st.listing}: the records, steps and files as they are now. Give this id to the reviewer; each line it writes carries "listed": "${st.listing}".`);
  if (st.errors.length || st.needed.length) { console.log(`${st.reviewed} compared, ${st.needed.length} still needed.`); process.exit(1); }
  console.log(`OK: ${st.reviewed} records and recipe steps compared with the code, none contradicted.`);
}

// ---------- the guide against itself ----------

// guide-work/contradictions.jsonl holds two kinds of line. A read: {"read": true, "reader", "date"}, which
// "contradictions" stamps with what the guide said then. A pair that cannot both be followed: {"a", "b", "what",
// "resolved"}, where a and b are record ids, "recipe:<id>" or "rule:<id>" (a business rule).
function contradictionStatus(prj, api, work, stamp) {
  const errors = []; const needed = [];
  const file = path.join(prj.work, 'contradictions.jsonl');
  const rows = jsonLines(file, errors);
  const now = new Map();
  for (const x of live(work)) if (x.r.id) now.set(x.r.id, hash(recordFingerprint(x.r) + JSON.stringify(x.r.scope)).slice(0, 8));
  for (const x of work.recipes) now.set(`recipe:${x.id}`, recipeFingerprint(prj, api, x, null).slice(0, 8));
  const listedFile = path.join(prj.work, 'contradictions-listed.json');
  const listings = readListings(listedFile);
  let stamped = 0; let lastRead = null; let open = 0; let pairs = 0;
  for (const x of rows) {
    const v = x.r; const p = (msg) => errors.push(`contradictions.jsonl line ${x.line + 1}: ${msg}`);
    if (v.read !== undefined) {
      if (v.read !== true) { p('a read line has "read": true'); continue; }
      if (!oneLine(v.reader)) p('needs "reader", who read the guide against itself');
      if (!isDate(v.date)) p('needs "date" as YYYY-MM-DD');
      if (!v.seen && !oneLine(v.listed)) { p('a read needs "listed", the id "contradictions" printed when it said what to read'); continue; }
      if (!v.seen && !listings[v.listed]) { p(`names listing ${JSON.stringify(v.listed)}, which "contradictions" did not print. Run it before the read, and copy the id it prints`); continue; }
      if (stamp && !v.seen) { v.seen = listings[v.listed]; stamped++; }
      if (v.seen) lastRead = v;
    } else {
      if (!oneLine(v.a) || !oneLine(v.b)) { p('a pair needs "a" and "b": record ids, "recipe:<id>" or "rule:<id>"'); continue; }
      if (!oneLine(v.what)) p('needs "what", one line: what cannot both be followed');
      if (!(v.resolved === null || oneLine(v.resolved))) p('"resolved" is null, or one line: what was changed so that both can be followed');
      pairs++;
      if (!oneLine(v.resolved)) { open++; needed.push(`${v.a} and ${v.b} cannot both be followed: ${v.what}`); }
    }
  }
  if (stamp && stamped && errors.length === 0) fs.writeFileSync(file, `${rows.map((x) => JSON.stringify(x.r)).join('\n')}\n`);
  const changed = lastRead ? [...now].filter(([id, fp]) => lastRead.seen[id] !== fp).map(([id]) => id) : [...now.keys()];
  if (!lastRead) needed.push('the guide has not been read against itself yet');
  else if (changed.length) needed.push(`${plural(changed.length, 'record or recipe')} changed since the guide was last read against itself: ${changed.join(', ')}`);
  const listing = stamp && errors.length === 0 ? saveListing(listedFile, listings, Object.fromEntries(now)) : null;
  return { errors, needed, stamped, changed, first: !lastRead, pairs, open, listing };
}

function cmdContradictions(prj) {
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors } = validate(prj, api, work, true);
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Fix the records first; "check" lists everything.'); }
  const st = contradictionStatus(prj, api, work, true);
  st.errors.forEach((e) => console.error(`error: ${e}`));
  if (st.stamped) console.log(`${plural(st.stamped, 'read')} recorded, with the guide as it was when the read was listed.`);
  st.needed.forEach((n) => console.log(`needed: ${n}`));
  if (st.listing) console.log(`listing ${st.listing}: the guide as it is now. Give this id to the reader; its read line is {"read": true, "listed": "${st.listing}", "reader": "...", "date": "..."}.`);
  if (st.errors.length || st.needed.length) process.exit(1);
  console.log(`OK: the guide was read against itself as it is now; ${plural(st.pairs, 'contradiction')} found, all resolved.`);
}

// ---------- changes to existing records ----------

// A changes file holds one JSON object per line: {"id", "set": {field: new value, whole}} or {"id", "remove": reason}.
// Several agents can each write one, and "change" applies them together or not at all.
function cmdChange(prj, opts) {
  const files = opts._.slice(1);
  if (files.length === 0) die('usage: node guide.mjs change <changes.jsonl> [<more.jsonl> ...]');
  const api = loadApi(prj); const work = loadWork(prj); const errors = [...work.errors];
  const byId = new Map(work.records.filter((x) => x.r.id).map((x) => [x.r.id, x]));
  const touched = new Map(); const todo = [];
  for (const f of files) {
    if (!isFile(path.resolve(f))) { errors.push(`${f} does not exist`); continue; }
    for (const row of jsonLines(path.resolve(f), errors)) {
      const c = row.r; const x = byId.get(c.id);
      if (!x) { errors.push(`${row.at}: no record has id ${JSON.stringify(c.id)}. A new record is a new line in a file under guide-work/records/, without an id.`); continue; }
      if (x.r.removed !== undefined) { errors.push(`${row.at}: ${c.id} was removed`); continue; }
      const set = c.set && typeof c.set === 'object' && !Array.isArray(c.set) && Object.keys(c.set).length ? c.set : null;
      const move = c.move !== undefined;
      if (move && !ITEM.has(c.move)) { errors.push(`${row.at}: "move" is the id of the item the record moves to`); continue; }
      if (move && c.move === x.r.item) { errors.push(`${row.at}: ${c.id} is already a record of item ${c.move}`); continue; }
      if (!move && !!set === oneLine(c.remove)) { errors.push(`${row.at}: a change has "id" and one of "set" (the fields to replace, each given whole), "remove" (the reason, one line) or "move" (the item it moves to, with "set" for what changes on the way)`); continue; }
      if (move && c.remove !== undefined) { errors.push(`${row.at}: a change either moves or removes a record`); continue; }
      const keys = set && !move ? Object.keys(set) : ['*'];
      if (set && Object.keys(set).some((k) => ['id', 'item', 'removed'].includes(k))) { errors.push(`${row.at}: "id", "item" and "removed" cannot be set. To move a fact to another item, use "move".`); continue; }
      // An authored record states what a person answered. A new wording needs the answer that supports it.
      if (set && !move && (set.statement !== undefined || set.fields !== undefined) && set.sources === undefined && (x.r.sources || []).some((src) => src?.kind === 'authored')) { errors.push(`${row.at}: ${c.id} rests on an authored source. Give "sources" in the same change, with the answer that supports the new wording.`); continue; }
      for (const k of keys) {
        const clash = [...touched].find(([t]) => t.startsWith(`${c.id}|`) && (k === '*' || t === `${c.id}|*` || t === `${c.id}|${k}`));
        if (clash) errors.push(`${row.at}: ${c.id} ${k === '*' ? 'is removed or moved' : `"${k}" is changed`} here and ${clash[0].endsWith('|*') ? 'removed or moved' : 'changed'} at ${clash[1]}. Decide between the two changes.`);
        touched.set(`${c.id}|${k}`, row.at);
      }
      todo.push([x, c, set, move]);
    }
  }
  const renamed = new Map(); const gone = new Set(); const recipesChanged = new Set();
  if (errors.length === 0) {
    const next = new Map();
    for (const y of work.records) { const m = typeof y.r.id === 'string' && y.r.id.match(/^(\d+\.\d+)\.(\d+)$/); if (m) next.set(m[1], Math.max(next.get(m[1]) || 0, Number(m[2]))); }
    for (const [x, c, set, move] of todo) {
      if (move) {
        const n = (next.get(c.move) || 0) + 1; next.set(c.move, n);
        const { id: _old, ...rest } = x.r;
        work.records.push({ file: x.file, at: x.at, line: x.line, r: { id: `${c.move}.${n}`, ...rest, ...(set || {}), item: c.move } });
        renamed.set(x.r.id, `${c.move}.${n}`);
        x.r = { id: x.r.id, removed: `moved to ${c.move}.${n}` };
      } else if (set) x.r = { ...x.r, ...set };
      else { gone.add(x.r.id); x.r = { id: x.r.id, removed: c.remove }; }
    }
    // A recipe names the records that govern its operations: follow a moved record, and drop a removed one.
    for (const rec of work.recipes) if (Array.isArray(rec.r.records) && rec.r.records.some((id) => renamed.has(id) || gone.has(id))) {
      rec.r.records = rec.r.records.filter((id) => !gone.has(id)).map((id) => renamed.get(id) || id); recipesChanged.add(rec);
    }
    errors.push(...validate(prj, api, work, true).errors);
  }
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Nothing was changed.'); }
  saveRecords(work);
  for (const rec of recipesChanged) fs.writeFileSync(path.join(prj.work, 'recipes', `${rec.id}.json`), `${JSON.stringify(rec.r, null, 2)}\n`);
  const removed = todo.filter(([, , set, move]) => !set && !move).length; const moved = todo.filter(([, , , move]) => move).length;
  console.log(`${plural(todo.length - removed - moved, 'record')} changed, ${removed} removed and ${moved} moved, from ${plural(files.length, 'file')}.${recipesChanged.size ? ` ${plural(recipesChanged.size, 'recipe')} updated to follow.` : ''} Run "quotes" and "write" again.`);
  for (const [from, to] of renamed) console.log(`moved: ${from} is now ${to}`);
}

// ---------- check ----------

function cmdCheck(prj, opts) {
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors, applies } = validate(prj, api, work, !!opts.draft);
  const warnings = [];
  if (live(work).some((x) => !x.r.id)) errors.push('some records have no id yet. Run "write".');
  errors.push(...quoteProblems(prj, work));
  let rendered = null;
  if (errors.length === 0) {
    rendered = renderGuide(prj, api, work, applies);
    warnings.push(...rendered.warnings);
    const disk = guideOnDisk(prj);
    for (const [name, body] of Object.entries(rendered.files)) {
      if (!(name in disk)) errors.push(`src/guide/${name} is missing. Run "write".`); else if (disk[name].replace(/\r\n/g, '\n').trimEnd() !== body.trimEnd()) errors.push(`src/guide/${name} differs from what the records give. It is written by "write", never by hand: change the records, then run "write".`);
    }
    for (const name of Object.keys(disk)) if (!(name in rendered.files)) errors.push(`src/guide/${name} is not made by the records. Everything in src/guide/ is published: remove it, or record it.`);
    for (const [name, body] of Object.entries(disk)) { const hit = secretIn(body); if (hit) errors.push(`src/guide/${name} looks like it holds a secret (${hit})`); }
    errors.push(...codeProblems(prj, rendered.langs));
    if (applies.get('7.8')?.applies === 'yes' && rendered.langs.length === 0) warnings.push('item 7.8 applies and src/guide/code/ holds no language folder yet.');
    for (const x of work.recipes) for (const [lang, list] of Object.entries(x.r.code || {})) for (const f of [].concat(list)) if (!isFile(path.join(prj.out, 'code', lang, f))) errors.push(`${x.at}: code file ${lang}/${f} does not exist under src/guide/code/`);
  }
  if (rendered) {
    const cr = codeReviewStatus(prj, work, rendered, false);
    errors.push(...cr.errors);
    if (opts.final) errors.push(...cr.needed.map((n) => `code review needed: ${n}`)); else if (cr.needed.length) warnings.push(`${plural(cr.needed.length, 'record or recipe step')} still to compare with the code before the guide is finished (node guide.mjs codecheck).`);
    const ct = contradictionStatus(prj, api, work, false);
    errors.push(...ct.errors);
    if (opts.final) errors.push(...ct.needed.map((n) => `contradiction check needed: ${n}`)); else if (ct.needed.length) warnings.push(`the guide is still to be read against itself before it is finished, or a contradiction is open (node guide.mjs contradictions).`);
    const st = blindStatus(prj, api, work, rendered);
    errors.push(...st.errors);
    if (opts.final) errors.push(...st.needed.map((n) => `blind run needed: ${n}`)); else if (st.needed.length) warnings.push(`${plural(st.needed.length, 'blind run')} still needed before the guide is finished (node guide.mjs blind).`);
  }
  const unknown = [...applies.values()].filter((a) => a.applies === 'unknown');
  if (opts.final && opts.draft) errors.push('--final and --draft cannot be used together');
  if (opts.draft && unknown.length) warnings.push(`${plural(unknown.length, 'item')} still unknown: ${unknown.map((a) => a.item).join(', ')}.`);
  if (opts.plugin) {
    const plug = path.resolve(opts.plugin);
    if (!isDir(path.join(plug, 'skills'))) errors.push(`${opts.plugin} holds no skills/ folder, so it is not a generated plugin`);
    else for (const x of live(work)) for (const s of x.r.sources || []) if (s.kind === 'sdk' && !isFile(path.join(plug, s.path)) && !isDir(path.join(plug, s.path)) && !inGuideCode(prj, s.path)) warnings.push(`${x.r.id}: sdk source ${s.path} is not in the plugin at ${opts.plugin}`);
  }
  warnings.forEach((w) => console.log(`warning: ${w}`));
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); console.error(`${plural(errors.length, 'error')}.`); process.exit(1); }
  const sizes = Object.entries(rendered.files).map(([n, b]) => [n, tokens(b)]).sort((a, b) => b[1] - a[1]);
  console.log(`OK: ${plural(live(work).length, 'record')}, ${plural(work.recipes.length, 'recipe')}, ${plural(Object.keys(rendered.files).length, 'file')} in src/guide/ (about ${sizes.reduce((n, [, t]) => n + t, 0)} tokens; largest ${sizes[0][0]}, about ${sizes[0][1]}).`);
}

// ---------- assemble: add the guide to a generated plugin ----------

function copyTree(from, to) {
  for (const f of walk(from)) { const t = path.join(to, rel(from, f)); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.copyFileSync(f, t); }
}

function languageSkill(prj, api, work, rendered, lang, slug) {
  const name = `${lang}-${slug}-guide`; const L = LANGUAGES[lang] || lang;
  const recs = (id) => rendered.core.filter((r) => r.item === id).sort((a, b) => natural(a.id, b.id));
  const goals = work.recipes.map((x) => x.r.goal.replace(/\.$/, ''));
  let description = `What to build with ${api.title} in a ${L} project, on the ${api.title} SDK: ${goals.length ? `${goals.join('; ')}. ` : ''}Load it when the user wants a feature built on ${api.title}, before writing code. It gives the recipes, templates, scripts and tests, and points to api-guide/ for how ${api.title} behaves. It does not replace ${lang}-integrate-${slug}, the SDK workflow.`;
  if (description.length > LIMITS.description) description = `What to build with ${api.title} in a ${L} project, on the ${api.title} SDK: recipes, templates, scripts and tests. Load it when the user wants a feature built on ${api.title}, before writing code. It points to api-guide/ for how ${api.title} behaves. It does not replace ${lang}-integrate-${slug}, the SDK workflow.`;
  const out = ['---', `name: ${JSON.stringify(name)}`, `description: ${JSON.stringify(description)}`, '---', '', `# ${api.title} guide (${L})`, '',
    `This skill holds the code. The facts are in \`<plugin-root>/api-guide/\` (the plugin root is the directory holding \`skills/\`): read \`api-guide/index.md\` before any other file there, a recipe included, then only the files of the stage the work is in. It is the one place that says which file holds which fact: a long part is split over several files, and the names alone do not show it. \`${lang}-integrate-${slug}\` stays the SDK workflow, and every call goes through the SDK.`, ''];
  if (work.recipes.length) out.push('## Goals and recipes', '', 'Read `api-guide/index.md` first, then the recipe of the goal.', '', ...mdTable(['Goal', 'Built', 'Recipe'], work.recipes.map((x) => [x.r.goal, x.r.default ? 'by default' : 'on request', `\`api-guide/recipes/${x.id}.md\``])), '');
  // Only the statement is shown here. A record with a table (the cases to try, say) names the file that holds it.
  const seeTable = (r) => { if (!Object.entries(r.fields || {}).some(([k, v]) => /(^|_)table$/.test(k) && Array.isArray(v?.columns) && v.rows?.length)) return ''; const f = Object.keys(rendered.files).find((n) => !n.includes('/') && rendered.files[n].includes(`\`${r.id}\`)*`)); return f ? ` The table is in \`api-guide/${f}\`, at \`${r.id}\`: read all of it.` : ''; };
  const section = (title, id, intro) => { const rs = recs(id); if (rs.length) out.push(`## ${title}`, '', ...(intro ? [intro, ''] : []), ...rs.map((r, k) => `${k + 1}. ${sentence(r.statement)}${seeTable(r)}`), ''); };
  section('Before you start', '11.2', 'Ask the user for these in one message, before creating anything. Fetch everything else yourself.');
  const files = codeFiles(prj, lang);
  for (const d of CODE_FOLDERS) {
    const mine = files.filter((c) => c.folder === d && c.headed);
    if (mine.length) out.push(`## ${d}/`, '', ...mdTable(['File', 'Purpose'], mine.map((c) => [`\`${c.name}\``, purposeOf(c.file) || ''])), '');
  }
  section('Scripts: how to run them', '12.6');
  section('Messages to the user', '11.3', 'Use the wording in `api-guide/working-rules.md` at the moments below.');
  section('SDK skills to load', '11.7');
  section('Rules', '11.4', 'These rules win over anything above that conflicts with them.');
  out.push('## Where the facts are', '', ...Object.entries(rendered.files).filter(([n]) => !n.includes('/') && n !== 'index.md' && !/-\d+\.\d+(-\d+)?\.md$/.test(n)).map(([n]) => `- \`api-guide/${n}\`: ${HOMES[n]?.[1] ?? ''}`), ...(rendered.hosts.length ? [`- \`api-guide/adapters/\`: ${rendered.hosts.join(', ')}`] : []), '');
  return { name, text: out.join('\n') };
}

function cmdAssemble(prj, opts) {
  if (!opts.plugin) die('assemble needs --plugin <the generated plugin directory>');
  const plug = path.resolve(opts.plugin);
  if (!isDir(path.join(plug, 'skills'))) die(`${opts.plugin} holds no skills/ folder. Generate the plugin first (apimatic plugin generate).`);
  const api = loadApi(prj); const work = loadWork(prj);
  const { errors, applies } = validate(prj, api, work, !!opts.draft);
  errors.push(...quoteProblems(prj, work));
  if (errors.length) { errors.forEach((e) => console.error(`error: ${e}`)); die('Fix the records first; "check" lists everything.'); }
  const rendered = renderGuide(prj, api, work, applies);
  const disk = guideOnDisk(prj);
  if (Object.entries(rendered.files).some(([n, b]) => (disk[n] || '').replace(/\r\n/g, '\n').trimEnd() !== b.trimEnd())) die('src/guide/ is not what the records give. Run "write", then "check".');

  const skills = path.join(plug, 'skills');
  const index = fs.readdirSync(skills).find((d) => d.endsWith('-index') && isFile(path.join(skills, d, 'SKILL.md')));
  let slug = index ? index.replace(/-index$/, '') : null;
  if (!slug) for (const lang of Object.keys(LANGUAGES)) { const d = isDir(path.join(skills, lang)) && fs.readdirSync(path.join(skills, lang)).find((n) => n.startsWith(`${lang}-integrate-`)); if (d) { slug = d.slice(`${lang}-integrate-`.length); break; } }
  if (!slug) die('could not find the plugin\'s index skill (skills/<slug>-index) or an integrate skill to take its name from.');

  const guideDir = path.join(plug, 'api-guide');
  fs.rmSync(guideDir, { recursive: true, force: true });
  for (const [name, body] of Object.entries(rendered.files)) { const f = path.join(guideDir, name); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body.endsWith('\n') ? body : `${body}\n`); }

  const made = [];
  for (const lang of rendered.langs) {
    if (!isDir(path.join(skills, lang))) die(`src/guide/code/${lang}/ has code, and the plugin has no skills/${lang}/. Add the language to the plugin, or remove the folder.`);
    const sk = languageSkill(prj, api, work, rendered, lang, slug);
    const dir = path.join(skills, lang, sk.name);
    fs.rmSync(dir, { recursive: true, force: true });
    for (const d of CODE_FOLDERS) if (isDir(path.join(prj.out, 'code', lang, d))) copyTree(path.join(prj.out, 'code', lang, d), path.join(dir, d));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), `${sk.text}\n`);
    made.push(sk.name);
    if (tokens(sk.text) > LIMITS.skill) console.log(`warning: ${sk.name}/SKILL.md is about ${tokens(sk.text)} tokens, over the limit of ${LIMITS.skill}. Shorten the records of items 11.2, 11.3, 11.4 and 12.6, or move detail into api-guide/.`);
  }

  if (index) {
    const file = path.join(skills, index, 'SKILL.md');
    const lines = readText(file).split('\n');
    const row = `| API guide | How ${api.title} behaves beyond its contracts, and what to build with it: credentials and environments, paging, errors and limits, webhooks, recipes, testing, going live and operating. Also for a question about it: code in the answer uses this plugin's SDK. | \`api-guide/index.md\` at the plugin root (the directory holding \`skills/\`), the index of the folder. Open the file of the stage the work is in${made.length ? `; for code, the guide skill of the project's language: ${made.map((n) => `\`${n}\``).join(', ')}` : ''}. |`;
    const at = lines.findIndex((l) => l.startsWith('| API guide |'));
    if (at >= 0) lines[at] = row; else { let last = -1; lines.forEach((l, k) => { if (/^\|.*\|\s*$/.test(l)) last = k; }); if (last < 0) die(`${rel(plug, file)} has no table to add the API guide row to.`); lines.splice(last + 1, 0, row); }
    const d = lines.findIndex((l) => l.startsWith('description:'));
    if (d >= 0 && !lines[d].includes('API guide')) {
      const next = lines[d].replace(/(Index of what this plugin provides: [^.]*)\./, '$1, API guide.');
      if (next !== lines[d] && next.length - 'description: '.length <= LIMITS.description + 2) lines[d] = next; else console.log('warning: the index skill\'s description was not changed; add "API guide" to it by hand.');
    }
    fs.writeFileSync(file, lines.join('\n'));
  } else console.log('warning: the plugin has no index skill, so no skill description leads to api-guide/. Regenerate the plugin with a current APIMatic CLI.');

  console.log(`${rel(prj.root, plug) || '.'}: api-guide/ (${plural(Object.keys(rendered.files).length, 'file')})${made.length ? `, ${made.map((n) => `skills/${n.split('-')[0]}/${n}`).join(', ')}` : ', no code folder'}${index ? `, and the API guide row in skills/${index}/SKILL.md` : ''}.`);
}

// ---------- main ----------

function cmdItems() {
  console.log(mdTable(['ID', 'Item', 'Home', 'Applies when', 'Already carried by'], ITEMS.map((it) => [it.id, it.name, it.home, it.when, it.carried || ''])).join('\n'));
}

const opts = parseArgs(process.argv.slice(2));
const command = opts._[0];
if (command === 'items') cmdItems();
else if (['facts', 'quotes', 'change', 'write', 'sample', 'review', 'check', 'assemble', 'blind', 'codecheck', 'contradictions'].includes(command)) {
  const prj = project(opts.input);
  ({ facts: cmdFacts, quotes: cmdQuotes, write: cmdWrite, sample: cmdSample, review: cmdReview, check: cmdCheck, assemble: cmdAssemble, blind: cmdBlind, codecheck: cmdCodecheck, contradictions: cmdContradictions, change: cmdChange })[command](prj, opts);
} else {
  console.error('usage: node guide.mjs <items | facts | quotes | change | write | sample | review | check | codecheck | contradictions | assemble | blind> [--input <project root>] [--plugin <dir>] [--draft] [--final] [--percent N]');
  process.exit(command ? 1 : 0);
}
