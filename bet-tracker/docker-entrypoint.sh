#!/bin/sh
set -e

# Apply schema changes on every container start using auto schema evolution.
#
# Uses `cds-deploy` (from @sap/cds, a production dep) not `cds deploy`
# (from @sap/cds-dk, a devDep that is pruned before the runtime image).
#
# --with-auto-schema-evolution behaviour (source: @sap/cds/lib/dbs/cds-deploy.js):
#   - Computes a delta between the stored CSN snapshot and the current model.
#   - Applies non-lossy DDL changes (ADD COLUMN, CREATE TABLE) automatically.
#   - Preserves every existing user row; CSV seed data uses UPSERT semantics.
#   - Fails loudly on breaking/lossy changes (DROP COLUMN, RENAME), so a schema
#     change never silently runs against a stale schema.
#
# Without this flag, cds-deploy drops and recreates all tables (data loss).
NODE_ENV=production npx cds-deploy --with-auto-schema-evolution

exec npx cds-serve
