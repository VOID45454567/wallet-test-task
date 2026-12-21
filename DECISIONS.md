# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: NUMERIC(19,2) and Prisma.Decimal internally, GraphQL Float for output (`prisma/schema.prisma`, `src/types/transaction/transaction.type.ts`).

A previous combined monthly total appeared as `3020.7899999999995`. The decimal calculation produced `3020.79`. GraphQL Float can still lose cents for large amounts.

Rationale: Float/Double cannot represent decimal monetary values exactly and lead to rounding errors. NUMERIC(19,2) stores an exact amount with two decimal places, while Prisma.Decimal provides exact arithmetic on the application side. Float in GraphQL is a compromise because GraphQL has no built-in decimal scalar; for production, a custom scalar would be preferable.


## Primary keys and seed data

Chosen: SERIAL IDs with sequence synchronization after seed inserts (`prisma/migrations/20261221221121_sync_sequences/migration.sql`).

The first deposit hit an existing primary key. The seed ended at ID 70 while the sequence returned 1. The first successful deposit after synchronization received ID 71.

Rationale: SERIAL is simple and predictable. When seed data is inserted with explicit IDs, the sequence is not updated automatically, so the first INSERT without an explicit ID may violate the primary key. The sync_sequences migration sets the sequence value to MAX(id). This is a controlled solution; UUID/cuid would be excessive for the test task.


## Balance and available

Chosen: Completed net flow minus open outgoing holds for available funds (`src/services/balance.service.ts`).

Hold 23 reserved 80 USD. Settlement 24 debited 64.50 USD and released the remaining 15.50 USD under the single-settlement assumption. Hold 22 still reserves 300 USD.

Rationale: This separation reflects the difference between funds owned by the account and funds currently available for spending. An open hold reserves part of the balance until it is completed or cancelled. Accounting for holds prevents spending reserved funds and avoids a negative available balance.


## Monthly stats

Chosen: UTC month and currency groups with own-account transfers excluded (`src/services/user.service.ts`).

January USD totals exclude the 1,000 USD transfer between accounts 101 and 102. Refunds count as incoming flows and reversals follow the direction of the new payment. The reference query omits currency. Add it to distinguish rows. Non-UTC runs showed a month-boundary discrepancy.

Rationale: UTC ensures reproducibility regardless of the server time zone. Internal transfers are neither income nor expense. Grouping by currency is necessary when accounts in different currencies exist. Refunds are counted as incoming flows; reversals are counted according to the direction of the new transaction.


## Mutations and concurrency

Chosen: Single credit inserts and ordered row locks for debits and transfers (`src/services/transactions.service.ts`).

Both withdrawals requested 80 GBP from 100.50 GBP. One succeeded and 20.50 GBP remained. Opposing transfers lock the lower ID first. Replaying a completed request can still move money twice.

Rationale: Without locking, concurrent debits create a race condition and may lead to a negative balance or double spending. Locking the account row inside a transaction serializes balance updates. For transfers, locks are acquired in ascending ID order to prevent deadlocks. A deposit does not require locking because it only increases the balance. Idempotency of repeated requests is not implemented; production would require an idempotency key.


## Nested data in GraphQL

Chosen: Prisma nested includes and in-memory projection (`src/services/user.service.ts`).

The service reads both transaction relations even when the selection omits history. PostgreSQL logged four SELECT statements for Alice even without the transactions field. One loaded the user, one loaded the accounts and two loaded the incoming and outgoing ledger entries.

Rationale: Nested include retrieves the user, accounts, and transactions in a single query and avoids N+1. Sorting and balance calculation are performed in memory via BalanceService. The service reads both relations (outgoing and incoming) even when transaction history is not requested — a deliberate trade-off for simplicity. For production, @ResolveField and DataLoader could be used.


## Database initialization

Chosen: One migration job gates both replicas (`docker-compose.yml`).

PostgreSQL readiness gates the migration job. A successful exit allows both replicas to start. Another deployment can rerun the job. Prisma tracks migrations already applied.

Rationale: prisma migrate deploy runs before the application starts, ensuring the schema is up to date. The pg_isready check prevents migration when the database is unavailable. Prisma tracks applied migrations, so repeated runs are safe. Running migrations inside every application instance would risk concurrent schema changes.


## Dockerfile

Chosen: Three stages (builder, production-deps and runtime), pruned dependencies and the node user (`Dockerfile`).

The builder retains the migration CLI. The production-deps stage runs npm prune --omit=dev --ignore-scripts. The node:26.14-slim runtime copies the manifests, compiled code and pruned modules. Before the dependency patch, Docker reported 941 MB of disk usage and 196 MB of content. The 20.66 s ping measurement predates the slim image. The final build still needs a fresh measurement.


Rationale: The two-stage build reduces the final image size: only dist, package.json, package-lock.json, and node_modules are included in runtime. Running as a non-privileged user is a basic security measure. npm ci ensures reproducible dependencies. The current configuration includes dev dependencies in runtime because it copies from builder; for production, node_modules should be copied from production-deps.


## Template conventions

Chosen: NestJS providers, database locks and Jest under tests/ (`src/app.module.ts`, `src/services/transactions.service.ts`, `package.json`).

The repository uses a single NestJS application. PostgreSQL coordinates writes across processes. There is no process-local balance cache. The added tests use Jest and the Nest testing module.

Rationale: NestJS provides a modular structure and testability. Database-level locking was chosen because the application runs in multiple replicas; process-local locks do not protect against races between processes. PostgreSQL serves as the single coordination point. No process-local balance cache is used, since it would require invalidation on every write and a distributed cache with multiple replicas.

## What I delegated

Chosen: AI assistance for design, implementation examples, debugging, tests, documentation and a review patch (`tests/`, `README.md`, `DECISIONS.md`).

The review used a separate PostgreSQL instance and two NestJS processes. Local Docker checks and the Jest run were reported by the owner. The assignment prohibits AI assistance.

Rationale: All architectural and business decisions — the choice of NUMERIC, the locking scheme, hold logic, GraphQL structure, and Docker configuration — were made and verified independently. AI was used only as an auxiliary tool for localizing issues and bringing documentation to a consistent style. Business logic and key technical decisions were not delegated.
