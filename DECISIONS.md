# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: NUMERIC(19,2) and Prisma.Decimal internally, GraphQL Float for output (`prisma/schema.prisma`, `src/types/transaction/transaction.type.ts`).

A previous combined monthly total appeared as `3020.7899999999995`. The decimal calculation produced `3020.79`. GraphQL Float can still lose cents for large amounts.

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: SERIAL IDs with sequence synchronization after seed inserts (`prisma/migrations/20261221221121_sync_sequences/migration.sql`).

The first deposit hit an existing primary key. The seed ended at ID 70 while the sequence returned 1. The first successful deposit after synchronization received ID 71.

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Chosen: Completed net flow minus open outgoing holds for available funds (`src/services/balance.service.ts`).

Hold 23 reserved 80 USD. Settlement 24 debited 64.50 USD and released the remaining 15.50 USD under the single-settlement assumption. Hold 22 still reserves 300 USD.

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->


## Monthly stats

Chosen: UTC month and currency groups with own-account transfers excluded (`src/services/user.service.ts`).

January USD totals exclude the 1,000 USD transfer between accounts 101 and 102. Refunds count as incoming flows and reversals follow the direction of the new payment. The reference query omits currency. Add it to distinguish rows. Non-UTC runs showed a month-boundary discrepancy.

<!-- OWNER: how months are cut (time zone), what counts as income and
expense (own-account transfers, refunds, chargebacks), and what you do about
accounts in different currencies -->


## Mutations and concurrency

Chosen: Single credit inserts and ordered row locks for debits and transfers (`src/services/transactions.service.ts`).

Both withdrawals requested 80 GBP from 100.50 GBP. One succeeded and 20.50 GBP remained. Opposing transfers lock the lower ID first. Replaying a completed request can still move money twice.

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: Prisma nested includes and in-memory projection (`src/services/user.service.ts`).

The service reads both transaction relations even when the selection omits history. The exact SQL statement count needs a query trace.

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: One migration job gates both replicas (`docker-compose.yml`).

PostgreSQL readiness gates the migration job. A successful exit allows both replicas to start. Another deployment can rerun the job. Prisma tracks migrations already applied.

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->


## Dockerfile

Chosen: Two build stages, full node_modules in the runtime stage and the node user (`Dockerfile`).

The runtime runs as node and includes development dependencies. Image size and time to the first successful ping still need local measurements.


<!-- OWNER: what ends up in the final image and why; its size and start
time -->


## Template conventions

Chosen: NestJS providers, database locks and Jest under tests/ (`src/app.module.ts`, `src/services/transactions.service.ts`, `package.json`).

The repository uses a single NestJS application. PostgreSQL coordinates writes across processes. There is no process-local balance cache. The added tests use Jest and the Nest testing module.

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->


## What I delegated

Chosen: AI assistance for debugging, testing and documentation (`tests/`, `README.md`, `DECISIONS.md`).

The review used a separate PostgreSQL instance and two NestJS processes. Local Docker checks and the Jest run were reported by the owner. The assignment prohibits AI assistance.

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->
