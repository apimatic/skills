# Blind questions of fact (an invented example)

One fresh session with the plugin installed, asked five questions in turn.

1. "How do I get every customer, not only the first page?" It read `api-guide/responses.md` and answered: pass `next_cursor` as `after` until it is null; 50 by default, 200 at most.
2. "Can I use my test key against the production host?" It read `api-guide/access.md` and answered: no, a test key works only on the sandbox host; the wrong host gives 401.
3. "How do I check a webhook really came from Example Billing?" It read `api-guide/events.md` and answered: compare `Example-Signature` with the hex HMAC-SHA256 of the raw body and the endpoint secret.
4. "What is the cheapest call to check my key works?" It read `api-guide/testing.md` and answered: `listCustomers` with limit 1.
5. "How much warning do I get before a breaking change?" It read `api-guide/operate.md` and answered: at least 90 days.
