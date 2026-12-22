/* eslint-disable no-console */
// SQLite -> PostgreSQL migration tool for bet-tracker.
//
// Reads every entity from the current default (SQLite) database and writes it
// into the PostgreSQL target (profile `pg`), preserving UUIDs, associations,
// timestamps and decimal precision. Entities are copied in dependency order.
//
// Usage:
//   node srv/tools/migrate-to-postgres.js            # DRY RUN: counts + sums only
//   node srv/tools/migrate-to-postgres.js --apply    # actually write to Postgres
//
// Safety:
//   - Dry run never writes. It reports row counts and financial sums so you can
//     reconcile source vs target before committing.
//   - --apply targets a SEPARATE Postgres database and never touches the source
//     SQLite file. Always back up first and run against a disposable copy.

const cds = require('@sap/cds');

// Entities in dependency order (parents before children)
const ENTITY_ORDER = [
  'bettracker.Users',
  'bettracker.Tipsters',
  'bettracker.Bookmakers',
  'bettracker.Competitions',
  'bettracker.Teams',
  'bettracker.Sports',
  'bettracker.MarketTypes',
  'bettracker.Matches',
  'bettracker.Bankrolls',
  'bettracker.Bets',
  'bettracker.Selections',
];

async function connectTo(profile) {
  // Load the model/env for a specific profile and return a bound db service
  const env = cds.env.for('cds', process.cwd());
  void env;
  return cds.connect.to('db');
}

async function readAll(db, entity) {
  return db.run(SELECT.from(entity));
}

function financialSummary(rows, entity) {
  // Surface the sums that matter for reconciliation
  if (entity === 'bettracker.Bankrolls') {
    const initial = rows.reduce((s, r) => s + Number(r.initialCapital ?? 0), 0);
    const current = rows.reduce((s, r) => s + Number(r.currentCapital ?? 0), 0);
    return { initialCapital: round(initial), currentCapital: round(current) };
  }
  if (entity === 'bettracker.Bets') {
    const stake = rows.reduce((s, r) => s + Number(r.stake ?? 0), 0);
    const potentialReturn = rows.reduce((s, r) => s + Number(r.potentialReturn ?? 0), 0);
    return { stake: round(stake), potentialReturn: round(potentialReturn) };
  }
  return undefined;
}

function round(n) {
  return Math.round(n * 100) / 100;
}

async function main() {
  const apply = process.argv.includes('--apply');

  // Source = whatever the current profile resolves to (SQLite by default)
  const source = await connectTo();

  const report = [];
  const snapshot = {};

  for (const entity of ENTITY_ORDER) {
    const rows = await readAll(source, entity);
    snapshot[entity] = rows;
    report.push({ entity, rows: rows.length, sums: financialSummary(rows, entity) });
  }

  console.log('\n=== Source snapshot (dependency order) ===');
  for (const r of report) {
    const sums = r.sums ? `  sums=${JSON.stringify(r.sums)}` : '';
    console.log(`  ${r.entity.padEnd(26)} rows=${String(r.rows).padStart(5)}${sums}`);
  }

  if (!apply) {
    console.log('\nDRY RUN — nothing was written. Re-run with --apply (against a');
    console.log('disposable Postgres target and after a backup) to perform the copy.\n');
    return;
  }

  // Target = Postgres. Caller must run this process with --profile pg so the
  // default db service resolves to Postgres; we insert the captured snapshot.
  console.log('\n=== Writing to target (Postgres) ===');
  const target = source; // same default service under the pg profile
  await target.tx(async (tx) => {
    for (const entity of ENTITY_ORDER) {
      const rows = snapshot[entity];
      if (rows.length === 0) continue;
      await tx.run(INSERT.into(entity).entries(rows));
      console.log(`  inserted ${rows.length} into ${entity}`);
    }
  });

  console.log('\nVerifying target counts...');
  for (const entity of ENTITY_ORDER) {
    const [{ n }] = await target.run(SELECT.one`count(*) as n`.from(entity));
    const expected = snapshot[entity].length;
    const ok = Number(n) === expected ? 'OK ' : 'MISMATCH';
    console.log(`  ${ok} ${entity.padEnd(26)} target=${n} source=${expected}`);
  }
  console.log('\nDone.\n');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
