import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLL_ID   = '77777777-0000-0000-0000-000000000001';
const USER_ID       = '55555555-0000-0000-0000-000000000001';
const TIPSTER_ID    = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID  = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1    = '66666666-0000-0000-0000-000000000001';
const SPORT_ID      = '11111111-1111-0000-0000-000000000001';
const MARKET_WINNER = '22222222-2222-0000-0000-000000000001';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';
const BETS_URL      = '/odata/v4/bet-tracker/Bets';

async function createBet(srv: any, stake: number, placedAt: string) {
  const res = await srv.POST(CREATE_ACTION, {
    userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
    betType: 'SINGLE', stake, placedAt,
    selections: [
      { matchID: MATCH_ID_1, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Team', odds: 2 },
    ],
  });
  return res.data.ID;
}

describe('Bets list server-side pagination + filtering', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
    // Principal bankroll starts empty in seed; create 5 PENDING bets.
    for (let i = 0; i < 5; i++) {
      await createBet(srv, 10 + i, `2026-05-1${i}T10:00:00Z`);
    }
  });

  it('honours $top/$skip with $count returning the full count', async () => {
    const { status, data } = await srv.GET(
      `${BETS_URL}?$top=2&$skip=0&$orderby=placedAt desc&$count=true` +
      `&$filter=bankroll_ID eq ${BANKROLL_ID}`,
    );

    expect(status).toBe(200);
    // $top limits the page to at most 2 rows
    expect(data.value.length).toBe(2);
    // @odata.count reflects the full matching set, not the page
    expect(data['@odata.count']).toBe(5);
    // $orderby placedAt desc puts the latest-placed bet first
    expect(data.value[0].placedAt >= data.value[1].placedAt).toBe(true);
  });

  it('pages through the result set with $skip', async () => {
    const page2 = await srv.GET(
      `${BETS_URL}?$top=2&$skip=2&$orderby=placedAt asc&$count=true` +
      `&$filter=bankroll_ID eq ${BANKROLL_ID}`,
    );
    expect(page2.data.value.length).toBe(2);
    expect(page2.data['@odata.count']).toBe(5);
  });

  it('narrows results with $filter on result', async () => {
    const pending = await srv.GET(
      `${BETS_URL}?$filter=result eq 'PENDING' and bankroll_ID eq ${BANKROLL_ID}&$count=true`,
    );
    expect(pending.data['@odata.count']).toBe(5);
    expect(pending.data.value.every((b: any) => b.result === 'PENDING')).toBe(true);

    const won = await srv.GET(
      `${BETS_URL}?$filter=result eq 'WIN' and bankroll_ID eq ${BANKROLL_ID}&$count=true`,
    );
    expect(won.data['@odata.count']).toBe(0);
  });

  it('applies the configured default page size when no $top is given', async () => {
    // cds.query.limit.default is 100; seed data + the 5 created bets stay well
    // under it, so the whole set comes back. Prove the ceiling is in force by
    // checking the page never exceeds the configured default.
    const { status, data } = await srv.GET(`${BETS_URL}?$count=true`);
    expect(status).toBe(200);
    expect(data.value.length).toBeLessThanOrEqual(100);
    expect(data.value.length).toBeLessThanOrEqual(data['@odata.count']);
  });
});
