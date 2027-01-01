# Item cards: make calls and handle responses (stages 5 and 6)

Read `records.md` first. A fact about one operation is a business rule and belongs to the `apimatic-business-rules` skill; these cards hold the conventions of the API as a whole.

## 5.1 Build a correct request

- **Applies when:** always. Carried by the SDK map and `business-rules/`, so it needs no record.
- **Must state:** nothing in the guide. Each operation's contract is in the SDK map.
- **Done when:** every operation named in a record or a recipe exists in the definition (`guide.mjs` checks this), and every SDK call in a code file exists in the SDK (the type-check shows this).

## 5.3 Pin the API version

- **Applies when:** the API has versions of its own, apart from the SDK's version.
- **Variants:** no versioning (a "no"); the version in the path; a version header, dated or numbered; a default version set on the account; a query parameter; fixed by the SDK build.
- **Must state:** the API version the SDK was built from; how a call selects a version, and what applies when it sends none. How changes are announced, and when a version stops working, are item 10.1.
- **Sources:** spec, sdk, web, live.
- **Done when:** the stated version is the API's and not the SDK package's.

## 5.4 Check generated code before running it

- **Applies when:** always.
- **Variants:** compile or type-check against the typed SDK; validate a value against the SDK's model at run time; send the call to the mock server and read its mismatch report; a validator the provider publishes.
- **Must state:** the order of the checks (type-check, then the tests, then the sandbox, or the mock server when there is none); a command only where the SDK skills do not already give it.
- **Sources:** sdk, authored.
- **Done when:** the checks run on a clean copy of one template.

## 5.5 Base URL, gateway and auth header

- **Applies when:** always. A host that sends calls through its own proxy adds a host record.
- **Variants:** direct to the provider through the SDK's server environment; a custom base URL (region, tenant, self-hosted); a host proxy that adds the credential; an outbound allowlist.
- **Must state:** the SDK option that sets the base URL; every server group that must be redirected with it, the token endpoint included; headers the provider requires besides authentication. A host record adds the proxy address pattern, how the SDK is given it (a base URL or a custom fetch), what the proxy adds and what the app must not send.
- **Sources:** spec, sdk; host records from the host's public docs.
- **Done when:** a test builds the client with each adapter's settings and the request goes to the expected host.

## 6.1 Parse the response shape

- **Applies when:** always.
- **Variants:** the bare resource; an envelope with data and metadata; a list envelope; a union chosen by a discriminator; errors inside a 200 body; no body; a file or a stream; a job handle to poll.
- **Must state:** the envelope's fields and where the SDK exposes them; fields that are null or absent in practice (found by the read sweep of `sdk-check.md`); units of amounts and sizes (money, bytes, durations), when the API has them; text or lists the answer cuts short, how to tell, and how to read the rest; date and time format and zone; id formats, and whether an id may go into an address, the API's or the app's own, as it is; for a file the API produces (a report or an export), its format and columns; for values that describe a result (times, durations, sizes, positions), how near they came when they were measured (`sdk-check.md`), and what the app shows when they are absent, which is never a reason to pay for the result again; what the app does with a value the SDK cannot place, such as an unknown enum value.
- **Must state, when a recipe shows or filters such values** (facts with their source, the rest as a `pattern`): a table of each kind of value a recipe shows: where its display format is stated (a unit, a currency, a percent or a number of decimals may stand in the schema and not in the value), and what the app shows for it. For dates: that a date without a time is the same day everywhere, and that a date with a time belongs to the viewer's day, also in a filter such as "due today", unless the API or the business fixes another zone. For lists: that an entry is matched by its id, or by a stated key when it has none, never by its position or its type, so that two fields of one type are not mixed up; and that a stored copy of a file is tied to its version or last change too, since a replaced file can keep its id. For parts that share a name: where one kind has another shape (plain text in one, formatted text in another).
- **Must state, when a recipe generates or converts a file** (mostly a `pattern`): what is stored with the file (the input, every option that changes it, and the variant), that the app shows these and not what the form holds now, and that changed input makes a new file; that a file with parts missing is not shown or offered as the whole, also after a reload; which formats keep the full quality and which plan allows them, and that the app claims no more quality than the source had: a file converted from a compressed one is not lossless.
- **Sources:** spec, sdk, live, docs.
- **Done when:** each "null in practice" claim has a `live` source, and every kind of value a recipe shows is in the table.

## 6.2 Page through lists

- **Applies when:** any operation returns a list.
- **Variants:** no paging; offset and limit; page number and size; a cursor or token; a next-page URL in the body; a Link header; paging by last id or time.
- **Must state:** default and maximum page size; default order; the end-of-list signal; whether a total is given; the SDK's paging helper, and the operations that must be paged by hand; whether writes during a walk can skip or repeat items; the filter or search syntax, when lists take one; for an object with parts inside parts (blocks, replies), how many calls a large one costs, and that the app shows the first level at once and reads a closed part only when a person opens it (a `pattern`).
- **Sources:** spec, sdk, docs, live.
- **Done when:** the variant matches how the SDK pages each list operation.

## 6.3 Recover from errors

- **Applies when:** always.
- **Variants:** *Body:* a problem-details object; a provider envelope with a code and field errors; plain text; errors inside a 200 body. *Identity:* the status only; a machine-readable code; a code with field errors.
- **Must state:** the body shape and the SDK error type that carries it; a table of code, meaning, what the app does and what to tell the user (what to tell the user is a `pattern` when no source gives it); the errors any call can return, and the errors met during setup, such as a missing account setting (an error that one operation returns for a rule of its own is a business rule); which errors may be retried; the request id to log; what the app does when the credential is revoked, which is never to grant access.
- **Sources:** spec, sdk, docs or web, live.
- **Done when:** every code in the table has a source. Handling code stays in the error-handling skill of each language.

## 6.4 Respect rate limits and retry

- **Applies when:** always. When the provider documents no limit, one record says so.
- **Variants:** not documented; a fixed window per key; limits per group of endpoints; limits per address or per resource; a concurrency limit; a quota per day or month; a cost in points per call.
- **Must state:** the numbers, their unit and what they count per (key, account, address); the response headers; the status and body when exceeded, and how long to wait; what the SDK retries by default, and what the app must change; patterns that use up the limit (polling, one call per item), with the cheaper way for each; response times the provider states, the operations that are slow, and the timeout to set; what a refusal for too many requests means for each kind of work (mostly a `pattern`): a job of several calls waits and goes on by itself, also while somebody watches it, one short call says that it is busy, and an upload is sent again while the app still holds the file; when jobs and people share a limit, how a person's save goes ahead of background reads, and from how many changes on one list query is cheaper than one read for each; for a quota per day or month, what background jobs and a page left open all day use of it, that this and a usual month's work fit, and what the app does when it is used up; differences in the sandbox, or that a test workspace has the limits of production and shares them with other apps, when a source says so.
- **Sources:** docs or web, sdk (the retry settings), live.
- **Done when:** the SDK's default retry statuses are compared with the provider's guidance, and each difference is a record.

## 6.5 Make writes safe to repeat

- **Applies when:** the API has any write, or any call that costs money.
- **Variants:** an idempotency key the provider documents; writes that are repeatable by design (a PUT, or a unique client reference); none documented, so the app records a claim before the write and re-reads after an unknown result; conditional writes with a version check.
- **Must state:** the variant for each class of write; for a key, the header name, how long it is remembered and what a repeat returns; what the SDK sends by default and whether the provider honours it; the three results of a write (refused, unknown, not sent) and how to settle an unknown one.
- **Must state, when one action of the user takes several calls** (content longer than one request may hold, an object and then its parts): the most one request may hold; where content may be cut: text at the end of a paragraph or a sentence, else between words, never inside a character such as an emoji, and with line breaks that only wrap the text joined first; whether the calls can be made in one; what is left at the provider when a later call fails; what the app stores after each call, on the server and not only in the page, so that a new try goes on after the last part saved, also after a reload, or what was saved is undone first; how it settles a part whose result is unknown; and what the user is told: that it failed, and which part is saved, on every page of the app until the user has dealt with it.
- **Must state, when a call costs money each time** (a fee or credits per call): what the provider keeps when its answer never arrives, for each way the recipes call it (a whole answer, a stream): whether it was charged, where the result can be found and by which fields, whether that copy is whole, and how long it can take to appear. A test call whose answer is thrown away shows this; ask whoever pays first. Then, mostly as a `pattern`: that the app looks there and uses the paid result before it pays again; and that an app that cannot save a result repeats the save and not the call, and makes no further paid call until saving works.
- **Must state, when people edit in the app** (mostly a `pattern`): that only fields the user changed are sent, and a field that was only opened is not; that where an update replaces the whole object or list, the app sends the current one, read in full just before, with the change in it; which entries that read leaves out (a linked object in the trash), and how the app finds and sends them too, since a list sent without them drops them; that text not yet saved survives a failed save, a refresh, a reload, the deletion of its object and a switch to another source, or the user is warned (card data and secrets are never kept for this).
- **Sources:** docs or web, spec, sdk, live.
- **Done when:** a test repeats one write and shows one resource. For an action of several calls: a test stops it after the first part, tries again, and finds each part once, or none after an undo.

## 6.6 Decide what to cache and how fresh it must be

- **Applies when:** the app reads the same data more than once per user action, calls are limited or billed, or an open page follows changes.
- **Variants:** no cache; a short lifetime for catalog-like reads; a local copy kept current by webhooks; conditional reads with an ETag.
- **Must state, per class of data** (the names the owner can change are one: of fields, choices and linked objects): its source of truth; the longest it may be out of date; what invalidates it; what is never cached.
- **Must state, for a page that lists every object of a kind** (all customers, all orders; owners ask for one even when no recipe has it): the full read, repeated at every start and once a day, and the events that keep the list complete in between, also for objects made outside the app. A query for what changed since a time never returns an object that was deleted or moved away, so state how the app finds those: with and without events, an open list drops one within about a minute (for a long list or a small quota, a longer time that is stated), by a check on a timer of its own that the query for changes does not put off.
- **Must state, when an open page follows changes** (mostly a `pattern`): that the page loads the current state again after its connection was lost; that a failed or partial refresh removes nothing and says how old the data is, while a complete one, a stated deletion or a loss of access does remove; that a switch to another source (a database, an account) happens only after the new one was read in full, and that else the old one stays and the app says why; that data kept this way grants no access (7.7); that the page says "live" only while updates do arrive, and how the app can tell; that one read of an object serves everybody who has it open, until it changes; that when the limit is reached in the middle of a read, the page shows what was read and the rest as still loading, never as failed.
- **Sources:** authored, docs.
- **Done when:** every read in a recipe falls in one class.

## 6.7 Avoid race conditions

- **Applies when:** two callers can change one resource, a user can change one field twice in a row, events can arrive out of order, or the app runs more than one instance.
- **Variants:** none known; version checks that answer 409 or 412; provider locks that refuse a second change in progress; an update that replaces a whole list, so two writers overwrite each other; events delivered twice or out of order; reads that lag behind writes; scheduled jobs run by several instances.
- **Must state:** the operations that can conflict and the status returned; the pattern for each (re-read and retry, newest timestamp wins, lease a job); which jobs are safe on several instances; what keeps a user from doing the same one-time or paid action twice (a second purchase of the same thing, a second sign-up, the same page created twice), and what happens to a session that is still open when the first one completes; what a call that is still running may write after the user has disconnected or cancelled; when a user changes one field twice, how the last choice wins: the next change to an object waits until the call before it and its retries have ended, and an older value of the same field is not sent again.
- **Sources:** docs, live, authored.
- **Done when:** every scheduled job in a script or template says whether two copies may run.
