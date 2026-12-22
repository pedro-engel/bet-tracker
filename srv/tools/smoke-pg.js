/* eslint-disable no-console */
// End-to-end smoke test against the connected database (use with --profile pg).
// Creates a user, bankroll and a SINGLE bet, settles it as WIN, and checks the
// bankroll capital moved by (potentialReturn - stake). Cleans up after itself.
//
// Run (PowerShell), with the local pg container up on 5433:
//   $env:cds_requires_db_credentials_host="localhost"
//   $env:cds_requires_db_credentials_port="5433"
//   $env:cds_requires_db_credentials_user="postgres"
//   $env:cds_requires_db_credentials_password="postgres"
//   $env:cds_requires_db_credentials_database="postgres"
//   $env:CDS_ENV="pg"; $env:CDS_TYPESCRIPT="true"
//   node srv/tools/smoke-pg.js

const cds = require('@sap/cds');

const U = '55555555-0000-0000-0000-0000000000f1';
const BR = '77777777-0000-0000-0000-0000000000f1';

async function main() {
  // Load and serve the model so BetTrackerService is available in-process
  const model = await cds.load('*');
  cds.model = cds.compile.for.nodejs(model);
  await cds.serve('all').from(cds.model);
  await cds.connect.to('db');
  const srv = await cds.connect.to('BetTrackerService');
  const admin = new cds.User({ id: 'smoke-admin', roles: ['admin'], attr: { userId: U } });

  await cds.db.run(INSERT.into('bettracker.Users').entries({ ID: U, name: 'Smoke', email: 'smoke@example.com' }));
  await cds.db.run(INSERT.into('bettracker.Bankrolls').entries({
    ID: BR, user_ID: U, name: 'Smoke BR', currency: 'BRL', initialCapital: 1000, currentCapital: 1000,
  }));

  // Need a sport + market type for the selection
  const sportId = '11111111-1111-0000-0000-0000000000f1';
  const mtId = '22222222-2222-0000-0000-0000000000f1';
  const bmId = '44444444-0000-0000-0000-0000000000f1';
  await cds.db.run(INSERT.into('bettracker.Sports').entries({ ID: sportId, name: 'Smoke Sport' }));
  await cds.db.run(INSERT.into('bettracker.MarketTypes').entries({ ID: mtId, name: 'Smoke Market' }));
  await cds.db.run(INSERT.into('bettracker.Bookmakers').entries({ ID: bmId, name: 'Smoke BM' }));

  const bet = await srv.tx({ user: admin }, (tx) =>
    tx.send('createBet', {
      userID: U, bankrollID: BR, bookmakerID: bmId,
      betType: 'SINGLE', stake: 100, placedAt: '2026-06-01T10:00:00Z',
      selections: [{ sportID: sportId, marketTypeID: mtId, pick: 'X', odds: 2.5 }],
    }),
  );
  console.log('created bet', bet.ID, 'totalOdds', bet.totalOdds, 'potentialReturn', bet.potentialReturn);

  const selId = bet.selections?.[0]?.ID;
  await srv.tx({ user: admin }, (tx) =>
    tx.send('updateBetResult', { betId: bet.ID, selections: [{ id: selId, result: 'WIN' }] }),
  );

  const [{ currentcapital, currentCapital }] = await cds.db.run(
    SELECT.from('bettracker.Bankrolls').columns('currentCapital').where({ ID: BR }),
  );
  const cap = Number(currentcapital ?? currentCapital);
  const expected = 1000 + (100 * 2.5 - 100); // 1150
  console.log(`currentCapital = ${cap} (expected ${expected})`);

  // Cleanup
  await cds.db.run(DELETE.from('bettracker.Selections').where({ bet_ID: bet.ID }));
  await cds.db.run(DELETE.from('bettracker.Bets').where({ ID: bet.ID }));
  await cds.db.run(DELETE.from('bettracker.Bankrolls').where({ ID: BR }));
  await cds.db.run(DELETE.from('bettracker.Users').where({ ID: U }));
  await cds.db.run(DELETE.from('bettracker.Sports').where({ ID: sportId }));
  await cds.db.run(DELETE.from('bettracker.MarketTypes').where({ ID: mtId }));
  await cds.db.run(DELETE.from('bettracker.Bookmakers').where({ ID: bmId }));

  if (cap !== expected) {
    console.error('SMOKE FAILED: capital mismatch');
    process.exit(1);
  }
  console.log('SMOKE OK');
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
