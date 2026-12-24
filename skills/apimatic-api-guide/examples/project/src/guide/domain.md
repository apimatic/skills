# Example Billing: Domain model

The entities of the API, how they relate and change state, and how to read the setup of one account. Written from records by `guide.mjs write`; each line ends with its evidence, its sources and its id.

## 2.1 Domain model

Variant: `resources that move through states`.

- A subscription links one customer to one plan and moves from pending to active when its first payment succeeds. *(stated; docs `content/guides/subscriptions.md`; spec `spec/openapi.yaml`; `2.1.1`)*
  - entities:
    - customer: a person or company that pays; SDK model Customer
    - subscription: a customer's recurring purchase of a plan; SDK model Subscription
  - states:
    - pending
    - active
    - past_due
    - cancelled
  - decision reads: the subscription's status
