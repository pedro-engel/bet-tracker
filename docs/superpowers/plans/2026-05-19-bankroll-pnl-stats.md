# Bankroll P&L Stats Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose a `getBankrollStats()` bound function on `Bankrolls` that returns P&L, win rate, ROI, and dimensional breakdowns by tipster and bookmaker.

**Architecture:** Repository fetches the bankroll, its bets, and all tipster/bookmaker lookup rows; business rule performs all in-memory computation and grouping; handler orchestrates the two and throws `ErrorBankrollNotFound` when the bankroll is absent.

**Tech Stack:** CAP CDS (OData V4 bound function), TypeScript, Jest + ts-jest, SQLite in-memory

---

## Files

| Action | Path |
|---|---|
| Modify | `bet-tracker/srv/user-service.cds` |
| Modify | `bet-tracker/srv/user-service.ts` |
| Modify | `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts` |
| Create | `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bankroll-not-found.ts` |
| Create | `bet-tracker/srv/services/bet-tracker-service/business-rules/bankroll-stats.ts` |
| Create | `bet-tracker/srv/services/bet-tracker-service/repositories/bankroll.repository.ts` |
| Create | `bet-tracker/srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts` |
| Create | `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bankroll-stats.test.ts` |
| Create | `bet-tracker/test/integration/bankroll-stats.test.ts` |
| Create | `bet-tracker/test/http/bankroll-stats.http` |

---

## Task 1: CDS — types and bound function

**Files:**
- Modify: `bet-tracker/srv/user-service.cds`

> **REQUIRED:** Before editing the CDS file, search cds-mcp with the query: `"bound function on entity projection actions block syntax"`. Also search for `"array of custom type return type"`. Verify the syntax below is correct; adjust if cds-mcp says otherwise.

- [ ] **Step 1: Search cds-mcp for bound function and array-of-type syntax**

  Run cds-mcp queries:
  - `bound function entity projection actions block`
  - `array of custom type CDS return type`

- [ ] **Step 2: Replace the full contents of `user-service.cds`**

```cds
using { bettracker as db } from '../db/schema';

type TipsterStats {
  id            : UUID;
  name          : String;
  totalBets     : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
}

type BookmakerStats {
  id            : UUID;
  name          : String;
  totalBets     : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
}

type BankrollStats {
  bankrollID    : UUID;
  bankrollName  : String;
  currency      : String;
  totalBets     : Integer;
  settledBets   : Integer;
  pendingBets   : Integer;
  wins          : Integer;
  losses        : Integer;
  halfWins      : Integer;
  halfLosses    : Integer;
  voids         : Integer;
  cancelled     : Integer;
  totalStaked   : Decimal(10,2);
  totalReturned : Decimal(10,2);
  profit        : Decimal(10,2);
  roi           : Decimal(10,4);
  winRate       : Decimal(10,4);
  averageOdds   : Decimal(10,4);
  byTipster     : array of TipsterStats;
  byBookmaker   : array of BookmakerStats;
}

service BetTrackerService {
  entity Users        as projection on db.Users;
  entity Bankrolls    as projection on db.Bankrolls
    actions {
      function getBankrollStats() returns BankrollStats;
    };
  entity Bets         as projection on db.Bets {
    *,
    @readonly result,
    @readonly settledAt
  };
  entity Selections   as projection on db.Selections;
  entity Bookmakers   as projection on db.Bookmakers;
  entity Tipsters     as projection on db.Tipsters;
  entity Matches      as projection on db.Matches;
  entity Teams        as projection on db.Teams;
  entity Competitions as projection on db.Competitions;

  action createBet(
    userID        : UUID,
    bankrollID    : UUID,
    tipsterID     : UUID,
    bookmakerID   : UUID,
    betType       : db.BetType,
    betDirection  : db.BetDirection,
    stake         : Decimal(10,2),
    placedAt      : Timestamp,
    notes         : String(500),
    selections    : many {
      matchID       : UUID;
      competitionID : UUID;
      description   : String(200);
      sport         : String(50);
      marketType    : String(50);
      pick          : String(100);
      odds          : Decimal(10,2);
    }
  ) returns Bets;

  action updateBetResult(
    betId      : UUID,
    selections : many {
      id     : UUID;
      result : db.BetResult;
    }
  ) returns Bets;
}
```

- [ ] **Step 3: Start `cds watch` and confirm no CDS compilation errors**

  Run: `cd bet-tracker && cds watch`
  Expected: server starts on port 4004 with no errors. Stop with Ctrl+C.

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/srv/user-service.cds
git commit -m "feat: add BankrollStats types and getBankrollStats bound function to CDS"
```

---

## Task 2: Error class + response message

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bankroll-not-found.ts`

- [ ] **Step 1: Add `BANKROLL_NOT_FOUND` to response-messages.ts**

  Replace the existing `response-messages.ts` content with:

```typescript
export const BET_RESPONSE_MESSAGES = {
  NO_SELECTIONS:                      'At least one selection is required',
  INVALID_STAKE:                      'Stake must be greater than zero',
  BET_NOT_FOUND:                      'Bet not found',
  BET_ALREADY_SETTLED:                'Bet has already been settled',
  INVALID_SELECTION_IDS:              "Selection IDs do not match the bet's selections",
  SELECTION_RESULT_CANNOT_BE_PENDING: 'Selection result cannot be PENDING',
  BANKROLL_NOT_FOUND:                 'Bankroll not found',
};
```

- [ ] **Step 2: Create `error-bankroll-not-found.ts`**

```typescript
import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBankrollNotFound extends BusinessError {
  // 404: bankroll ID does not exist
  constructor() {
    super(HttpStatusCode.NotFound, BET_RESPONSE_MESSAGES.BANKROLL_NOT_FOUND);
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts \
        bet-tracker/srv/services/bet-tracker-service/common/errors/error-bankroll-not-found.ts
git commit -m "feat: add ErrorBankrollNotFound and BANKROLL_NOT_FOUND message"
```

---

## Task 3: Business rule — BankrollStatsRule (TDD)

**Files:**
- Create: `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bankroll-stats.test.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/business-rules/bankroll-stats.ts`

- [ ] **Step 1: Write the failing unit test**

  Create `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bankroll-stats.test.ts`:

```typescript
import { describe, it, expect } from '@jest/globals';
import BankrollStatsRule from '../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats';

const BANKROLL = { ID: 'b1', name: 'Principal', currency: 'BRL' };

// Helper: minimal bet record
function bet(overrides: Record<string, unknown>) {
  return {
    ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN',
    tipster_ID: 't1', bookmaker_ID: 'bk1', ...overrides,
  };
}

const TIPSTERS: Record<string, string>   = { t1: 'Pedro Silva', t2: 'BetGuru' };
const BOOKMAKERS: Record<string, string> = { bk1: 'Bet365', bk2: 'Betway' };

describe('BankrollStatsRule', () => {
  describe('profit per result type', () => {
    it('WIN: profit = stake * (totalOdds - 1)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(100);
      expect(stats.totalStaked).toBe(100);
      expect(stats.totalReturned).toBe(200);
    });

    it('LOSS: profit = -stake, returned = 0', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 50, totalOdds: 1.8, result: 'LOSS' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(-50);
      expect(stats.totalReturned).toBe(0);
    });

    it('HALF_WIN: profit = (stake/2) * (totalOdds - 1)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'HALF_WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(50);
      expect(stats.totalReturned).toBe(150);
    });

    it('HALF_LOSS: profit = -(stake/2)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'HALF_LOSS' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(-50);
      expect(stats.totalReturned).toBe(50);
    });

    it('VOID: profit = 0, stake counts in totalStaked', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'VOID' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(0);
      expect(stats.totalStaked).toBe(100);
      expect(stats.totalReturned).toBe(100);
    });

    it('CANCELLED: profit = 0, stake counts in totalStaked', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 80, totalOdds: 1.5, result: 'CANCELLED' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(0);
      expect(stats.totalStaked).toBe(80);
    });

    it('PENDING bets are excluded from all financial calculations', () => {
      const bets = [
        bet({ stake: 100, totalOdds: 2.0, result: 'WIN' }),
        bet({ ID: '2', stake: 200, totalOdds: 1.5, result: 'PENDING' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.totalStaked).toBe(100);
      expect(stats.pendingBets).toBe(1);
      expect(stats.settledBets).toBe(1);
      expect(stats.totalBets).toBe(2);
    });
  });

  describe('win rate', () => {
    it('is wins / (wins + losses + halfWins + halfLosses)', () => {
      const bets = [
        bet({ ID: '1', result: 'WIN' }),
        bet({ ID: '2', result: 'LOSS' }),
        bet({ ID: '3', result: 'VOID' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.winRate).toBe(0.5);
    });

    it('is 0 when no decisive results', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ result: 'VOID' })], TIPSTERS, BOOKMAKERS);
      expect(stats.winRate).toBe(0);
    });
  });

  describe('ROI', () => {
    it('is profit / totalStaked * 100', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.roi).toBe(100);
    });

    it('is 0 when no bets', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [], TIPSTERS, BOOKMAKERS);
      expect(stats.roi).toBe(0);
    });
  });

  describe('averageOdds', () => {
    it('is mean totalOdds across settled bets', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN' }),
        bet({ ID: '2', stake: 50, totalOdds: 3.0, result: 'LOSS' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.averageOdds).toBe(2.5);
    });

    it('is 0 when no settled bets', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [], TIPSTERS, BOOKMAKERS);
      expect(stats.averageOdds).toBe(0);
    });
  });

  describe('dimensional grouping', () => {
    it('byTipster groups bets by tipster_ID and sums their metrics', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN', tipster_ID: 't1', bookmaker_ID: 'bk1' }),
        bet({ ID: '2', stake: 50, totalOdds: 1.5, result: 'LOSS', tipster_ID: 't2', bookmaker_ID: 'bk1' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.byTipster).toHaveLength(2);
      const pedro = stats.byTipster.find((t: any) => t.id === 't1');
      expect(pedro.name).toBe('Pedro Silva');
      expect(pedro.wins).toBe(1);
      expect(pedro.profit).toBe(100);
    });

    it('byBookmaker groups bets by bookmaker_ID', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN', tipster_ID: 't1', bookmaker_ID: 'bk1' }),
        bet({ ID: '2', stake: 50, totalOdds: 1.5, result: 'LOSS', tipster_ID: 't1', bookmaker_ID: 'bk2' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.byBookmaker).toHaveLength(2);
      const bet365 = stats.byBookmaker.find((b: any) => b.id === 'bk1');
      expect(bet365.name).toBe('Bet365');
      expect(bet365.wins).toBe(1);
    });

    it('null tipster_ID groups under id=null, name="Unknown"', () => {
      const stats = BankrollStatsRule.compute(
        BANKROLL,
        [bet({ tipster_ID: null, bookmaker_ID: null, result: 'VOID' })],
        TIPSTERS,
        BOOKMAKERS,
      );
      const unknown = stats.byTipster.find((t: any) => t.id === null);
      expect(unknown).toBeDefined();
      expect(unknown.name).toBe('Unknown');
    });
  });
});
```

- [ ] **Step 2: Run the test — expect compile/import failure**

  Run: `cd bet-tracker && npm test -- --testPathPattern="bankroll-stats" --silent=false 2>&1 | head -30`
  Expected: error about missing module (the business rule file doesn't exist yet).

- [ ] **Step 3: Create the business rule**

  Create `bet-tracker/srv/services/bet-tracker-service/business-rules/bankroll-stats.ts`:

```typescript
type BankrollRecord = { ID: string; name: string; currency: string };
type BetRecord = { ID: string; stake: number; totalOdds: number; result: string; tipster_ID: string | null; bookmaker_ID: string | null };

const BankrollStatsRule = {
  // Computes full P&L stats for a bankroll from its bets and lookup maps
  compute(
    bankroll: BankrollRecord,
    bets: BetRecord[],
    tipsters: Record<string, string>,
    bookmakers: Record<string, string>,
  ): Record<string, unknown> {
    const settled = bets.filter(b => b.result !== 'PENDING');
    const pending = bets.filter(b => b.result === 'PENDING');
    const overall = this._metrics(settled);
    const avgOdds = settled.length > 0
      ? this._round(settled.reduce((s, b) => s + Number(b.totalOdds), 0) / settled.length, 4)
      : 0;

    return {
      bankrollID:   bankroll.ID,
      bankrollName: bankroll.name,
      currency:     bankroll.currency,
      totalBets:    bets.length,
      settledBets:  settled.length,
      pendingBets:  pending.length,
      ...overall,
      averageOdds: avgOdds,
      byTipster:   this._groupBy(settled, b => b.tipster_ID, tipsters),
      byBookmaker: this._groupBy(settled, b => b.bookmaker_ID, bookmakers),
    };
  },

  // Groups bets by a key function and computes metrics per group
  _groupBy(
    bets: BetRecord[],
    keyFn: (b: BetRecord) => string | null,
    nameMap: Record<string, string>,
  ): Record<string, unknown>[] {
    const groups = new Map<string, { id: string | null; bets: BetRecord[] }>();
    for (const b of bets) {
      const id  = keyFn(b);
      const key = id ?? '__unknown__';
      if (!groups.has(key)) groups.set(key, { id, bets: [] });
      groups.get(key)!.bets.push(b);
    }
    return Array.from(groups.values()).map(({ id, bets: g }) => ({
      id,
      name:      id ? (nameMap[id] ?? 'Unknown') : 'Unknown',
      totalBets: g.length,
      ...this._metrics(g),
    }));
  },

  // Computes financial and count metrics for a set of settled bets
  _metrics(bets: BetRecord[]): Record<string, unknown> {
    let wins = 0, losses = 0, halfWins = 0, halfLosses = 0, voids = 0, cancelled = 0;
    let totalStaked = 0, totalReturned = 0;

    for (const b of bets) {
      const s = Number(b.stake);
      const o = Number(b.totalOdds);
      totalStaked += s;
      switch (b.result) {
        case 'WIN':       wins++;       totalReturned += s * o;                   break;
        case 'LOSS':      losses++;                                                break;
        case 'HALF_WIN':  halfWins++;   totalReturned += (s / 2) * o + (s / 2);  break;
        case 'HALF_LOSS': halfLosses++; totalReturned += s / 2;                   break;
        case 'VOID':      voids++;      totalReturned += s;                       break;
        case 'CANCELLED': cancelled++;  totalReturned += s;                       break;
      }
    }

    const profit   = totalReturned - totalStaked;
    const decisive = wins + losses + halfWins + halfLosses;
    return {
      wins, losses, halfWins, halfLosses, voids, cancelled,
      totalStaked:   this._round(totalStaked, 2),
      totalReturned: this._round(totalReturned, 2),
      profit:        this._round(profit, 2),
      roi:           totalStaked > 0 ? this._round(profit / totalStaked * 100, 4) : 0,
      winRate:       decisive > 0    ? this._round(wins / decisive, 4)            : 0,
    };
  },

  // Rounds a number to the given decimal places
  _round(value: number, decimals: number): number {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
  },
};

export default BankrollStatsRule;
```

- [ ] **Step 4: Run the unit tests — expect all to pass**

  Run: `cd bet-tracker && npm test -- --testPathPattern="bankroll-stats" --silent=false 2>&1`
  Expected: all tests in `bankroll-stats.test.ts` pass.

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/business-rules/bankroll-stats.ts \
        bet-tracker/test/unit/services/bet-tracker-service/business-rules/bankroll-stats.test.ts
git commit -m "feat: add BankrollStatsRule with unit tests"
```

---

## Task 4: Repository + Handler + Route + Integration tests (TDD)

**Files:**
- Create: `bet-tracker/test/integration/bankroll-stats.test.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/repositories/bankroll.repository.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts`
- Modify: `bet-tracker/srv/user-service.ts`

### Step 1 — Write the failing integration test

The seed data for bankroll `77777777-0000-0000-0000-000000000001` (Principal, BRL) contains:
- Bet `88888888-...-001`: SINGLE, stake 50, totalOdds 1.85, result **WIN** → profit = 50 × 0.85 = 42.50, returned = 92.50
- Bet `88888888-...-002`: SINGLE, stake 30, totalOdds 1.75, result **LOSS** → profit = -30, returned = 0
- Bets `004` and `006`: PENDING → excluded

Therefore: totalStaked = 80, totalReturned = 92.50, profit = 12.50, roi = 12.50/80×100 = 15.625, winRate = 1/(1+1) = 0.5, averageOdds = (1.85+1.75)/2 = 1.8

- [ ] **Step 1: Create the integration test**

  Create `bet-tracker/test/integration/bankroll-stats.test.ts`:

```typescript
import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLL_ID = '77777777-0000-0000-0000-000000000001';
const UNKNOWN_ID  = '00000000-0000-0000-0000-000000000000';
const STATS_URL   = (id: string) =>
  `/odata/v4/bet-tracker/Bankrolls('${id}')/BetTrackerService.getBankrollStats()`;

describe('getBankrollStats bound function', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  it('returns P&L stats for an existing bankroll', async () => {
    const { status, data } = await srv.GET(STATS_URL(BANKROLL_ID));

    expect(status).toBe(200);
    expect(data.bankrollID).toBe(BANKROLL_ID);
    expect(data.bankrollName).toBe('Principal');
    expect(data.currency).toBe('BRL');

    // 4 bets total (2 settled, 2 pending) in seed data for this bankroll
    expect(data.totalBets).toBe(4);
    expect(data.settledBets).toBe(2);
    expect(data.pendingBets).toBe(2);

    expect(data.wins).toBe(1);
    expect(data.losses).toBe(1);
    expect(data.totalStaked).toBe(80);
    expect(data.totalReturned).toBe(92.5);
    expect(data.profit).toBe(12.5);
    expect(data.roi).toBe(15.625);
    expect(data.winRate).toBe(0.5);
    expect(data.averageOdds).toBe(1.8);

    expect(Array.isArray(data.byTipster)).toBe(true);
    expect(data.byTipster.length).toBeGreaterThan(0);
    expect(Array.isArray(data.byBookmaker)).toBe(true);
    expect(data.byBookmaker.length).toBeGreaterThan(0);
  });

  it('returns 404 for a bankroll that does not exist', async () => {
    let err: any;
    try {
      await srv.GET(STATS_URL(UNKNOWN_ID));
    } catch (e: any) { err = e; }

    expect(err.status).toBe(404);
  });
});
```

- [ ] **Step 2: Run the integration test — expect failure (handler not yet wired)**

  Run: `cd bet-tracker && npm test -- --testPathPattern="bankroll-stats" --silent=false 2>&1 | tail -20`
  Expected: fails because `getBankrollStats` is not registered.

- [ ] **Step 3: Create the repository**

  Create `bet-tracker/srv/services/bet-tracker-service/repositories/bankroll.repository.ts`:

```typescript
const BankrollRepository = {
  // Fetches a bankroll by ID; returns null if not found
  async getBankrollById(bankrollID: string): Promise<any | null> {
    return await SELECT.one.from('bettracker.Bankrolls').where({ ID: bankrollID }) || null;
  },

  // Fetches all bets for a bankroll
  async getBetsByBankrollId(bankrollID: string): Promise<any[]> {
    return await SELECT.from('bettracker.Bets').where({ bankroll_ID: bankrollID }) || [];
  },

  // Fetches all tipsters as an id->name map
  async getAllTipsters(): Promise<Record<string, string>> {
    const rows = await SELECT.from('bettracker.Tipsters') || [];
    return Object.fromEntries(rows.map((t: any) => [t.ID, t.name]));
  },

  // Fetches all bookmakers as an id->name map
  async getAllBookmakers(): Promise<Record<string, string>> {
    const rows = await SELECT.from('bettracker.Bookmakers') || [];
    return Object.fromEntries(rows.map((b: any) => [b.ID, b.name]));
  },
};

export { BankrollRepository };
```

- [ ] **Step 4: Create the handler**

  Create `bet-tracker/srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts`:

```typescript
import { ErrorBankrollNotFound } from '../../common/errors/error-bankroll-not-found';
import BankrollStatsRule from '../../business-rules/bankroll-stats';
import { BankrollRepository } from '../../repositories/bankroll.repository';

const GetBankrollStatsHandler = {
  // Fetches bankroll + bets + lookups, computes stats, throws 404 if bankroll absent
  async get(bankrollID: string): Promise<unknown> {
    const bankroll  = await BankrollRepository.getBankrollById(bankrollID);
    if (!bankroll) throw new ErrorBankrollNotFound();

    const bets       = await BankrollRepository.getBetsByBankrollId(bankrollID);
    const tipsters   = await BankrollRepository.getAllTipsters();
    const bookmakers = await BankrollRepository.getAllBookmakers();

    return BankrollStatsRule.compute(bankroll, bets, tipsters, bookmakers);
  },
};

export default GetBankrollStatsHandler;
```

- [ ] **Step 5: Register the bound function in user-service.ts**

> **REQUIRED:** Before editing, check cds-mcp for: `"srv.on bound function entity key req.params"` to confirm how to extract the entity key from `req.params` for a bound function. The standard pattern is `req.params[0].ID` — verify this.

  Replace the full contents of `bet-tracker/srv/user-service.ts`:

```typescript
import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';
import GetBankrollStatsHandler from './services/bet-tracker-service/handler/on/get-bankroll-stats.handler';

module.exports = (srv: Service) => {
  srv.on('createBet', async (req: any) => {
    try {
      return await OnCreateBetHandler.create(req.data);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('updateBetResult', async (req: any) => {
    try {
      return await OnUpdateBetResultHandler.settle(req.data.betId, req.data.selections);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('getBankrollStats', 'Bankrolls', async (req: any) => {
    try {
      const bankrollID: string = req.params[0].ID;
      return await GetBankrollStatsHandler.get(bankrollID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });
};
```

- [ ] **Step 6: Run all tests — expect all to pass**

  Run: `cd bet-tracker && npm test --silent=false 2>&1 | tail -30`
  Expected: all tests pass (unit + both integration test files).

- [ ] **Step 7: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/repositories/bankroll.repository.ts \
        bet-tracker/srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler.ts \
        bet-tracker/srv/user-service.ts \
        bet-tracker/test/integration/bankroll-stats.test.ts
git commit -m "feat: implement getBankrollStats handler, repository, and integration tests"
```

---

## Task 5: HTTP tests

**Files:**
- Create: `bet-tracker/test/http/bankroll-stats.http`

- [ ] **Step 1: Create the HTTP test file**

  Create `bet-tracker/test/http/bankroll-stats.http`:

```http
@base = http://localhost:4004/odata/v4/bet-tracker

# Seed IDs (from test/data CSVs)
@bankrollPrincipal = 77777777-0000-0000-0000-000000000001
@bankrollChampions = 77777777-0000-0000-0000-000000000002


# ============================================================
# HAPPY PATH
# ============================================================

### STATS — Principal bankroll (has 2 settled bets: WIN + LOSS)
### Expected: profit=12.5, roi=15.625, winRate=0.5, averageOdds=1.8
GET {{base}}/Bankrolls('{{bankrollPrincipal}}')/BetTrackerService.getBankrollStats()


### STATS — Champions bankroll (has 2 settled bets: MULTIPLE WIN + SYSTEM PENDING)
### Expected: at least one settled bet
GET {{base}}/Bankrolls('{{bankrollChampions}}')/BetTrackerService.getBankrollStats()


# ============================================================
# VERIFY — inspect the raw bankrolls to understand seed data
# ============================================================

### LIST — all bankrolls
GET {{base}}/Bankrolls

### LIST — all bets with their bankroll association
GET {{base}}/Bets?$select=ID,bankroll_ID,result,stake,totalOdds&$orderby=bankroll_ID,result


# ============================================================
# ERROR CASES
# ============================================================

### ERROR — bankroll does not exist (expect 404)
GET {{base}}/Bankrolls('00000000-dead-beef-0000-000000000000')/BetTrackerService.getBankrollStats()
```

- [ ] **Step 2: Start the server and smoke-test the happy path**

  Run: `cd bet-tracker && cds watch`
  Open the `.http` file in VS Code, run the first request, confirm:
  - HTTP 200
  - `profit` = 12.5
  - `byTipster` and `byBookmaker` arrays present

  Run the 404 request — confirm HTTP 404.

- [ ] **Step 3: Commit**

```bash
git add bet-tracker/test/http/bankroll-stats.http
git commit -m "test: add HTTP smoke tests for getBankrollStats"
```
