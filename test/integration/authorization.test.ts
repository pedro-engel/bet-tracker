import { describe, it, expect, beforeEach, beforeAll } from '@jest/globals';
import cds from '@sap/cds';

// Two owners mapped via the mocked user's `userId` attribute
const USER_A = '55555555-0000-0000-0000-000000000001'; // seeded Pedro
const USER_B = '55555555-0000-0000-0000-00000000000b';
const BANKROLL_A = '77777777-0000-0000-0000-000000000001'; // seeded, owned by A
const BANKROLL_B = '77777777-0000-0000-0000-0000000000bb';

// Builds a cds.User whose id drives owner scoping via $user.userId
function userWith(userId: string, roles: string[] = []): any {
  return new cds.User({ id: userId, roles, attr: { userId } } as any);
}

describe('ownership authorization', () => {
  const test = cds.test(__dirname + '/../..', '--in-memory');
  let srv: any;

  beforeAll(async () => {
    srv = await cds.connect.to('BetTrackerService');
  });

  beforeEach(async () => {
    await (cds as any).test.data?.reset?.();
    await test.data.reset();
    // Seed a second user + bankroll owned by B
    const db = await cds.connect.to('db');
    await db.run(
      INSERT.into('bettracker.Users').entries({ ID: USER_B, name: 'Bianca', email: 'bianca@example.com' }),
    );
    await db.run(
      INSERT.into('bettracker.Bankrolls').entries({
        ID: BANKROLL_B, user_ID: USER_B, name: 'B Bankroll', currency: 'BRL',
        initialCapital: 500, currentCapital: 500,
      }),
    );
  });

  it('a user only sees their own bankrolls', async () => {
    const asA = userWith(USER_A);
    const rows = await srv.tx({ user: asA }, (tx: any) =>
      tx.run(SELECT.from('BetTrackerService.Bankrolls')),
    );
    const ownerIds = new Set(rows.map((r: any) => r.user_ID));
    expect(ownerIds.has(USER_A)).toBe(true);
    expect(ownerIds.has(USER_B)).toBe(false);
  });

  it("a user cannot read another user's bankroll by id", async () => {
    const asA = userWith(USER_A);
    const row = await srv.tx({ user: asA }, (tx: any) =>
      tx.run(SELECT.one.from('BetTrackerService.Bankrolls').where({ ID: BANKROLL_B })),
    );
    expect(row ?? null).toBeNull();
  });

  it("a user cannot read another user's bets", async () => {
    // Give B a bet
    const db = await cds.connect.to('db');
    const betId = '88888888-0000-0000-0000-0000000000bb';
    await db.run(
      INSERT.into('bettracker.Bets').entries({
        ID: betId, user_ID: USER_B, bankroll_ID: BANKROLL_B,
        betType: 'SINGLE', stake: 10, totalOdds: 2, potentialReturn: 20,
        result: 'PENDING', placedAt: '2026-06-01T10:00:00Z',
      }),
    );

    const asA = userWith(USER_A);
    const rows = await srv.tx({ user: asA }, (tx: any) =>
      tx.run(SELECT.from('BetTrackerService.Bets').where({ user_ID: USER_B })),
    );
    expect(rows.length).toBe(0);
  });

  it('an admin sees all bankrolls', async () => {
    const asAdmin = userWith('admin-user', ['admin']);
    const rows = await srv.tx({ user: asAdmin }, (tx: any) =>
      tx.run(SELECT.from('BetTrackerService.Bankrolls')),
    );
    const ownerIds = new Set(rows.map((r: any) => r.user_ID));
    expect(ownerIds.has(USER_A)).toBe(true);
    expect(ownerIds.has(USER_B)).toBe(true);
  });

  describe('action ownership enforcement', () => {
    const SPORT_ID = '11111111-1111-0000-0000-000000000001';
    const MARKET_WINNER = '22222222-2222-0000-0000-000000000001';
    const MATCH_ID = '66666666-0000-0000-0000-000000000001';

    it("rejects createBet into another user's bankroll", async () => {
      const asB = userWith(USER_B);
      // B tries to create a bet in A's bankroll
      await expect(
        srv.tx({ user: asB }, (tx: any) =>
          tx.send('createBet', {
            userID: USER_B,
            bankrollID: BANKROLL_A,
            bookmakerID: '44444444-0000-0000-0000-000000000001',
            betType: 'SINGLE',
            stake: 10,
            placedAt: '2026-06-01T10:00:00Z',
            selections: [
              { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'X', odds: 2 },
            ],
          }),
        ),
      ).rejects.toMatchObject({ code: 403 });
    });

    it('forces the new bet owner to the authenticated user', async () => {
      const asB = userWith(USER_B);
      const bet: any = await srv.tx({ user: asB }, (tx: any) =>
        tx.send('createBet', {
          userID: USER_A, // spoofed — must be ignored
          bankrollID: BANKROLL_B,
          bookmakerID: '44444444-0000-0000-0000-000000000001',
          betType: 'SINGLE',
          stake: 10,
          placedAt: '2026-06-01T10:00:00Z',
          selections: [
            { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'X', odds: 2 },
          ],
        }),
      );
      expect(bet.user_ID).toBe(USER_B);
    });

    it("rejects updateBetResult on another user's bet", async () => {
      // Create a bet owned by B
      const asB = userWith(USER_B);
      const bet: any = await srv.tx({ user: asB }, (tx: any) =>
        tx.send('createBet', {
          bankrollID: BANKROLL_B,
          bookmakerID: '44444444-0000-0000-0000-000000000001',
          betType: 'SINGLE',
          stake: 10,
          placedAt: '2026-06-01T10:00:00Z',
          selections: [
            { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'X', odds: 2 },
          ],
        }),
      );
      const selId = bet.selections?.[0]?.ID
        ?? (await srv.tx({ user: asB }, (tx: any) =>
          tx.run(SELECT.one.from('BetTrackerService.Bets').where({ ID: bet.ID }).columns((b: any) => { b.selections((s: any) => { s.ID }) })),
        ))?.selections?.[0]?.ID;

      // A tries to settle B's bet
      const asA = userWith(USER_A);
      await expect(
        srv.tx({ user: asA }, (tx: any) =>
          tx.send('updateBetResult', {
            betId: bet.ID,
            selections: [{ id: selId, result: 'WIN' }],
          }),
        ),
      ).rejects.toMatchObject({ code: 403 });
    });
  });
});
