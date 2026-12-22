import { describe, expect, it, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const ACTION = '/odata/v4/bet-tracker/createBet';

const USER_ID        = '55555555-0000-0000-0000-000000000001';
const BANKROLL_ID    = '77777777-0000-0000-0000-000000000001';
const TIPSTER_ID     = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID   = '44444444-0000-0000-0000-000000000001';
const MATCH_ID       = '66666666-0000-0000-0000-000000000001';
const COMPETITION_ID = '22222222-0000-0000-0000-000000000001';
const SPORT_ID       = '11111111-1111-0000-0000-000000000001';
const MARKET_WINNER  = '22222222-2222-0000-0000-000000000001';
const MARKET_GOALS   = '22222222-2222-0000-0000-000000000002';
const MARKET_BTTS    = '22222222-2222-0000-0000-000000000003';
const MARKET_SCORER  = '22222222-2222-0000-0000-000000000005';

describe('createBet action', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  it('SINGLE bet: computes totalOdds and potentialReturn from one selection', async () => {
    const { status, data } = await srv.POST(ACTION, {
      userID       : USER_ID,
      bankrollID   : BANKROLL_ID,
      tipsterID    : TIPSTER_ID,
      bookmakerID  : BOOKMAKER_ID,
      betType      : 'SINGLE',
      stake        : 50,
      placedAt     : '2026-05-14T10:00:00Z',
      notes        : 'Test single bet',
      selections   : [
        { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Real Madrid', odds: 1.85 },
      ],
    });

    expect(status).toBe(200);
    expect(data.totalOdds).toBeCloseTo(1.85, 5);
    expect(data.potentialReturn).toBeCloseTo(50 * 1.85, 5);
    expect(data.result).toBe('PENDING');
  });

  it('MULTIPLE bet: totalOdds is product of all selection odds', async () => {
    const { status, data } = await srv.POST(ACTION, {
      userID       : USER_ID,
      bankrollID   : BANKROLL_ID,
      tipsterID    : TIPSTER_ID,
      bookmakerID  : BOOKMAKER_ID,
      betType      : 'MULTIPLE',
      stake        : 40,
      placedAt     : '2026-05-14T11:00:00Z',
      selections   : [
        { matchID: MATCH_ID,                               sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Real Madrid', odds: 2.00 },
        { matchID: '66666666-0000-0000-0000-000000000002', sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'PSG',         odds: 2.10 },
        { matchID: '66666666-0000-0000-0000-000000000003', sportID: SPORT_ID, marketTypeID: MARKET_BTTS,   pick: 'Yes',         odds: 1.75 },
      ],
    });

    const expectedOdds = 2.00 * 2.10 * 1.75;
    expect(status).toBe(200);
    expect(data.totalOdds).toBeCloseTo(expectedOdds, 4);
    expect(data.potentialReturn).toBeCloseTo(40 * expectedOdds, 4);
  });

  it('tournament-level bet: no matchID, competitionID set', async () => {
    const { status, data } = await srv.POST(ACTION, {
      userID       : USER_ID,
      bankrollID   : BANKROLL_ID,
      tipsterID    : TIPSTER_ID,
      bookmakerID  : BOOKMAKER_ID,
      betType      : 'SINGLE',
      stake        : 20,
      placedAt     : '2026-05-14T12:00:00Z',
      notes        : 'Top scorer bet',
      selections   : [
        {
          competitionID : COMPETITION_ID,
          description   : 'Mbappe - Top Scorer UCL',
          sportID       : SPORT_ID,
          marketTypeID  : MARKET_SCORER,
          pick          : 'Kylian Mbappe',
          odds          : 8.00,
        },
      ],
    });

    expect(status).toBe(200);
    expect(data.totalOdds).toBeCloseTo(8.00, 5);
    expect(data.potentialReturn).toBeCloseTo(160, 5);
  });

  it('rejects bet with no selections (400)', async () => {
    let responseError: any;
    try {
      await srv.POST(ACTION, {
        userID       : USER_ID,
        bankrollID   : BANKROLL_ID,
        tipsterID    : TIPSTER_ID,
        bookmakerID  : BOOKMAKER_ID,
        betType      : 'SINGLE',
        stake        : 10,
        placedAt     : '2026-05-14T13:00:00Z',
        selections   : [],
      });
    } catch (error: any) {
      responseError = error;
    }

    expect(responseError.status).toBe(400);
  });

  it('rejects bet with stake = 0 (400)', async () => {
    let responseError: any;
    try {
      await srv.POST(ACTION, {
        userID       : USER_ID,
        bankrollID   : BANKROLL_ID,
        tipsterID    : TIPSTER_ID,
        bookmakerID  : BOOKMAKER_ID,
        betType      : 'SINGLE',
        stake        : 0,
        placedAt     : '2026-05-14T14:00:00Z',
        selections   : [
          { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'Juventus', odds: 1.65 },
        ],
      });
    } catch (error: any) {
      responseError = error;
    }

    expect(responseError.status).toBe(400);
  });

  it('rejects SINGLE bet with more than one selection (400)', async () => {
    let responseError: any;
    try {
      await srv.POST(ACTION, {
        userID       : USER_ID,
        bankrollID   : BANKROLL_ID,
        tipsterID    : TIPSTER_ID,
        bookmakerID  : BOOKMAKER_ID,
        betType      : 'SINGLE',
        stake        : 10,
        placedAt     : '2026-05-14T15:00:00Z',
        selections   : [
          { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'A', odds: 1.65 },
          { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_BTTS,   pick: 'Yes', odds: 1.80 },
        ],
      });
    } catch (error: any) {
      responseError = error;
    }

    expect(responseError.status).toBe(400);
  });

  it('rejects MULTIPLE bet with only one selection (400)', async () => {
    let responseError: any;
    try {
      await srv.POST(ACTION, {
        userID       : USER_ID,
        bankrollID   : BANKROLL_ID,
        tipsterID    : TIPSTER_ID,
        bookmakerID  : BOOKMAKER_ID,
        betType      : 'MULTIPLE',
        stake        : 10,
        placedAt     : '2026-05-14T16:00:00Z',
        selections   : [
          { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'A', odds: 1.65 },
        ],
      });
    } catch (error: any) {
      responseError = error;
    }

    expect(responseError.status).toBe(400);
  });

  it('rejects a selection with odds below 1 (400)', async () => {
    let responseError: any;
    try {
      await srv.POST(ACTION, {
        userID       : USER_ID,
        bankrollID   : BANKROLL_ID,
        tipsterID    : TIPSTER_ID,
        bookmakerID  : BOOKMAKER_ID,
        betType      : 'SINGLE',
        stake        : 10,
        placedAt     : '2026-05-14T17:00:00Z',
        selections   : [
          { matchID: MATCH_ID, sportID: SPORT_ID, marketTypeID: MARKET_WINNER, pick: 'A', odds: 0.5 },
        ],
      });
    } catch (error: any) {
      responseError = error;
    }

    expect(responseError.status).toBe(400);
  });
});
