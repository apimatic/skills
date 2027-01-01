# Hard cases

Test those that can happen in the code before the review and not after it (*Checking the code* in `recipes-and-code.md`). Item 11.4 tells the agent to try them in the finished app.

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
| A first payment takes days, or fails later | Nothing opens before it arrived, and the user can start again, also with another choice |
| An object is deleted at the provider, and no event arrives | An open list drops it within the time the guide states |
| An object has many closed parts | It opens without reading them, and each is read when it is opened |
| A stranger sends a webhook setup key while setup is closed | It is refused, and real events still pass |
| Somebody changed at the provider what a user edits here | Text and choice stay, and the page shows both values; the app's own copy takes the value just read, so the next save works, also after a reload |
| Two writes for one key meet (a form and an import, a user and the app itself), also when the key has no entry yet | All writes for one key run one after the other, under one lock for each key, the same for every path, across every running copy of the app, each after reading again under it; a job goes batch by batch: it locks the keys of the batch, reads them once, writes and lets go |
| A user's change and one the app makes itself (a new message opens a closed entry again) meet | The app makes its own change only when the value just read still calls for it, else it does not send that field, and the page says why. Compare values and not times: clocks and their steps differ |
| A new message comes for an entry that exists | The entry is looked up at the provider, not only in a copy; the message counts as the newest, whatever date is stored there; its file replaces only files the app added for the same sender, once it has arrived |
| What a visitor sends, or its file, cannot reach the provider (it is down, limits calls, refuses the credential or has no calls left) | The server keeps it and sends it later, once; the page says that it is on its way, and "received" only of what the provider has. What is right only now, such as a payment, is refused instead |
| What a visitor was told is on its way still waits, or the provider refuses it, for any reason | The owner sees it with its sender, content and reason, and what to do, and can correct it there and send it again |
| An entry that waited or was refused is sent after a newer one, by the app or by the owner | It replaces nothing newer, by the order in which the app received them (an imported row: by its own date), and only adds what the newer one lacks, such as its file |
| A form, a reply or its file is sent twice, or its answer is lost | It is there once |
| Text, a file or a row is too long, empty, incomplete or refused | The reason and the limit are shown and the text stays; neither the browser nor the app cuts, drops or replaces anything without a word |
| The session ends, or the entry is deleted, while somebody types | The text is still there, also after the same person signs in again, until they send or close it |
| Somebody signs out, or their address or password is replaced | The session ends on the server, also after a restart; a late answer and the browser's cache show nothing. A restart alone signs nobody out |
| A page stays open all day, on a plan with few calls | A change shows within minutes of somebody looking; checks get rarer while nothing changes, also after the app's own writes, and a usual month fits the plan |
| The owner renames or deletes a field, a choice or a name that the app shows, offers or sets itself (a first status) | It is found by its id; new names show within minutes, also on an open page; nothing is refused for it: what is gone (not what never was there) is left out, whoever picked it, also from what waits or was refused, and the owner is told what. Only what the result rests on (its text, its key, a price, a paid choice) is not left out: that waits for the owner, or is refused where it is right only now |
| A shown object is deleted at the provider | As soon as a call shows it, the app says so and takes it off the list |
| A value is missing, or a time is read in another time zone | It shows as missing and not as another value; a time names its zone |
| A file of rows is imported twice, repeats a key, is older than what is there, or lacks a column, a date or its time | Rows without a date or its time are taken too, and no date is made up; a time that the provider needs and the file lacks is named in the row's result and decides nothing. Newer data stays, by each row's own date, and so does what came in after the file was given; where dates do not tell (one is missing, or a time is missing and they may be the same day), the owner says first, once for the file, whether it is newer. Of two rows with one key and the same date, or none, the lower wins. Each row's result is shown |
| Strangers flood a public form | Each visitor is limited, and a refused try does not count; what is over a limit for all together is sent later, not refused |
| The provider fails, and the app tells its own page | Not with status 502 or 504, which some hosts replace |
