# Local PostgreSQL & migration

The default dev/test setup uses in-memory SQLite (fast). For a **persistent
local** database, use the `pg` profile backed by PostgreSQL.

## Run against PostgreSQL locally

```bash
# 1. Start Postgres (loopback only). Uses port 5433 to avoid clashing with a
#    local 5432; adjust pg.yml if you prefer another port.
docker compose -f pg.yml up -d

# 2. Point CAP at it (PowerShell example). The pg profile reads credentials
#    from these env vars; never commit real values.
$env:cds_requires_db_credentials_host="localhost"
$env:cds_requires_db_credentials_port="5433"
$env:cds_requires_db_credentials_user="postgres"
$env:cds_requires_db_credentials_password="postgres"
$env:cds_requires_db_credentials_database="postgres"

# 3. Deploy the schema (one-off) and run the server
npm run deploy:pg
npm run watch:pg
```

The full container stack (`docker-compose.yml`) runs Postgres + a one-shot
`db-deploy` + the backend (serving the `pg` profile) + the frontend. Schema
deploy is a separate one-shot service, so it runs once rather than on every
backend start/replica.

## Migrating existing SQLite data → PostgreSQL

> Always back up the source first and run against a **disposable** Postgres
> target. The source SQLite file is never modified.

```bash
# Dry run: reports row counts and financial sums for reconciliation
node srv/tools/migrate-to-postgres.js

# Apply (run with the pg profile so the default db resolves to Postgres):
#   set the cds_requires_db_credentials_* env vars, then:
node srv/tools/migrate-to-postgres.js --apply
```

The tool copies entities in dependency order (Users → … → Bets → Selections),
preserving UUIDs, associations, timestamps and decimal precision, then verifies
target counts against the source.

## Cross-database note (identifier casing)

PostgreSQL folds unquoted identifiers to lower case, so raw rows come back as
`user_id`/`currentcapital` instead of the CSN `user_ID`/`currentCapital` that
SQLite returns. The OData/service layer maps names correctly, but custom
repository reads of flattened columns go through `readField`/`normalizeRow`
(`srv/services/bet-tracker-service/common/read-field.ts`) so the same code runs
on both databases. The atomic capital update (`+=`/`-=`) is verified to work on
PostgreSQL.
