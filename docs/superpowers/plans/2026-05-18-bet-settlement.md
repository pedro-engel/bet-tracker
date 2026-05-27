# Bet Settlement — `updateBetResult` Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a `updateBetResult` action that accepts all selection results in one call, auto-derives the bet result via a priority-based computation engine, sets `settledAt`, and prevents re-settlement or direct PATCH of `Bets.result`/`Bets.settledAt`.

**Architecture:** Schema adds `result` to `Selections`; `@readonly` on `Bets.result`/`Bets.settledAt` blocks direct PATCH. Pure business logic (computation, validation) is TDD-first with unit tests. Repositories and handler are thin. Integration tests verify the full OData stack.

**Tech Stack:** SAP CAP, TypeScript, CDS OData V4, Jest + ts-jest, SQLite in-memory, axios `HttpStatusCode`

---

## File Map

**Created:**
- `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bet-not-found.ts`
- `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bet-already-settled.ts`
- `bet-tracker/srv/services/bet-tracker-service/common/errors/error-invalid-selection-ids.ts`
- `bet-tracker/srv/services/bet-tracker-service/common/errors/error-pending-selection-result.ts`
- `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-result-computation.ts`
- `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`
- `bet-tracker/srv/services/bet-tracker-service/handler/on/update-bet-result.handler.ts`
- `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts`
- `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts`
- `bet-tracker/test/integration/bet-settlement.test.ts`

**Modified:**
- `bet-tracker/db/schema.cds`
- `bet-tracker/srv/user-service.cds`
- `bet-tracker/srv/user-service.ts`
- `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts`
- `bet-tracker/srv/services/bet-tracker-service/repositories/bet.repository.ts`
- `bet-tracker/srv/services/bet-tracker-service/repositories/selection.repository.ts`
- `bet-tracker/test/data/bettracker-Selections.csv`

---

## Task 1: Schema Changes + Seed Data

**Files:**
- Modify: `bet-tracker/db/schema.cds`
- Modify: `bet-tracker/srv/user-service.cds`
- Modify: `bet-tracker/test/data/bettracker-Selections.csv`

- [ ] **Step 1: Add `result` field to `Selections` in `db/schema.cds`**

Replace the `Selections` entity:

```cds
entity Selections : cuid {
  bet         : Association to Bets;
  match       : Association to Matches;        // null for non-match bets
  competition : Association to Competitions;   // set when bet is on a tournament-level market

  description : String(200);  // e.g. "Neymar - Top Scorer of Copa do Brasil"
  sport       : String(50);
  marketType  : String(50);
  pick        : String(100);
  odds        : Decimal(10,2);
  result      : BetResult default 'PENDING';
}
```

- [ ] **Step 2: Update `srv/user-service.cds` — protect Bets fields and add action**

Replace the entire file:

```cds
using { bettracker as db } from '../db/schema';

service BetTrackerService {
  entity Users        as projection on db.Users;
  entity Bankrolls    as projection on db.Bankrolls;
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

- [ ] **Step 3: Add `result` column to `test/data/bettracker-Selections.csv`**

Replace the entire file:

```csv
ID,bet_ID,match_ID,competition_ID,description,sport,marketType,pick,odds,result
99999999-0000-0000-0000-000000000001,88888888-0000-0000-0000-000000000001,66666666-0000-0000-0000-000000000001,,,Futebol,Match Winner,Real Madrid,1.85,PENDING
99999999-0000-0000-0000-000000000002,88888888-0000-0000-0000-000000000002,66666666-0000-0000-0000-000000000002,,,Futebol,Total Goals,Over 2.5,1.75,PENDING
99999999-0000-0000-0000-000000000003,88888888-0000-0000-0000-000000000003,66666666-0000-0000-0000-000000000003,,,Futebol,Match Winner,Paris Saint-Germain,2.10,PENDING
99999999-0000-0000-0000-000000000004,88888888-0000-0000-0000-000000000003,66666666-0000-0000-0000-000000000004,,,Futebol,Match Winner,Juventus,2.20,PENDING
99999999-0000-0000-0000-000000000005,88888888-0000-0000-0000-000000000004,66666666-0000-0000-0000-000000000004,,,Futebol,Match Winner,Juventus,1.65,PENDING
99999999-0000-0000-0000-000000000006,88888888-0000-0000-0000-000000000005,66666666-0000-0000-0000-000000000002,,,Futebol,Match Winner,Manchester City,1.90,PENDING
99999999-0000-0000-0000-000000000007,88888888-0000-0000-0000-000000000005,66666666-0000-0000-0000-000000000003,,,Futebol,Both Teams to Score,Yes,1.75,PENDING
99999999-0000-0000-0000-000000000008,88888888-0000-0000-0000-000000000005,66666666-0000-0000-0000-000000000004,,,Futebol,Asian Handicap,Benfica -0.5,2.95,PENDING
99999999-0000-0000-0000-000000000009,88888888-0000-0000-0000-000000000006,,22222222-0000-0000-0000-000000000001,Mbappe - Top Scorer,Futebol,Top Scorer,Kylian Mbappe,8.00,PENDING
99999999-0000-0000-0000-000000000010,88888888-0000-0000-0000-000000000007,66666666-0000-0000-0000-000000000001,,,Futebol,Match Winner,Real Madrid,2.00,PENDING
99999999-0000-0000-0000-000000000011,88888888-0000-0000-0000-000000000007,,22222222-0000-0000-0000-000000000002,Salah - Top Scorer PL,Futebol,Top Scorer,Mohamed Salah,3.25,PENDING
```

- [ ] **Step 4: Commit**

```bash
git add bet-tracker/db/schema.cds bet-tracker/srv/user-service.cds bet-tracker/test/data/bettracker-Selections.csv
git commit -m "feat: add result to Selections, readonly Bets.result/settledAt, define updateBetResult action"
```

---

## Task 2: Error Classes + Response Messages

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/common/response-messages.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bet-not-found.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-bet-already-settled.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-invalid-selection-ids.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/common/errors/error-pending-selection-result.ts`

- [ ] **Step 1: Add 4 new constants to `common/response-messages.ts`**

```typescript
export const BET_RESPONSE_MESSAGES = {
  NO_SELECTIONS:                      'At least one selection is required',
  INVALID_STAKE:                      'Stake must be greater than zero',
  BET_NOT_FOUND:                      'Bet not found',
  BET_ALREADY_SETTLED:                'Bet has already been settled',
  INVALID_SELECTION_IDS:              "Selection IDs do not match the bet's selections",
  SELECTION_RESULT_CANNOT_BE_PENDING: 'Selection result cannot be PENDING',
};
```

- [ ] **Step 2: Create `error-bet-not-found.ts`**

```typescript
import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBetNotFound extends BusinessError {
  // 404: bet ID does not exist
  constructor() {
    super(HttpStatusCode.NotFound, BET_RESPONSE_MESSAGES.BET_NOT_FOUND);
  }
}
```

- [ ] **Step 3: Create `error-bet-already-settled.ts`**

```typescript
import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBetAlreadySettled extends BusinessError {
  // 422: cannot re-settle a bet whose result is not PENDING
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.BET_ALREADY_SETTLED);
  }
}
```

- [ ] **Step 4: Create `error-invalid-selection-ids.ts`**

```typescript
import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorInvalidSelectionIds extends BusinessError {
  // 422: payload IDs don't exactly match the bet's selection IDs
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.INVALID_SELECTION_IDS);
  }
}
```

- [ ] **Step 5: Create `error-pending-selection-result.ts`**

```typescript
import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorPendingSelectionResult extends BusinessError {
  // 422: caller passed PENDING as a selection result, which is not a valid settlement value
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.SELECTION_RESULT_CANNOT_BE_PENDING);
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/common/
git commit -m "feat: add settlement error classes and response messages"
```

---

## Task 3: BetResultComputation (TDD)

**Files:**
- Create: `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-result-computation.ts`

- [ ] **Step 1: Write the failing unit test**

Create `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts`:

```typescript
import { describe, it, expect } from '@jest/globals';
import BetResultComputation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation';

const sel = (result: string) => ({ result });

describe('BetResultComputation', () => {
  describe('SINGLE bet — direct mapping', () => {
    it.each([
      ['WIN',       'WIN'      ],
      ['LOSS',      'LOSS'     ],
      ['VOID',      'VOID'     ],
      ['HALF_WIN',  'HALF_WIN' ],
      ['HALF_LOSS', 'HALF_LOSS'],
      ['CANCELLED', 'CANCELLED'],
    ])('selection %s → bet %s', (selResult, expected) => {
      expect(BetResultComputation.compute('SINGLE', [sel(selResult)])).toBe(expected);
    });
  });

  describe('MULTIPLE — all CANCELLED → VOID', () => {
    it('all three selections CANCELLED', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('CANCELLED'), sel('CANCELLED'), sel('CANCELLED')])).toBe('VOID');
    });
  });

  describe('MULTIPLE — any LOSS → LOSS (highest priority)', () => {
    it('single LOSS among WINs', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + VOID still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('VOID'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + HALF_WIN still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('HALF_WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + HALF_LOSS still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('HALF_LOSS'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + CANCELLED still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('CANCELLED'), sel('WIN')])).toBe('LOSS');
    });
  });

  describe('MULTIPLE — any HALF_LOSS (no LOSS) → HALF_LOSS', () => {
    it('HALF_LOSS + WIN + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_LOSS'), sel('WIN'), sel('WIN')])).toBe('HALF_LOSS');
    });
    it('HALF_LOSS + VOID + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_LOSS'), sel('VOID'), sel('WIN')])).toBe('HALF_LOSS');
    });
    it('HALF_WIN + HALF_LOSS → HALF_LOSS beats HALF_WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('HALF_LOSS'), sel('WIN')])).toBe('HALF_LOSS');
    });
  });

  describe('MULTIPLE — any HALF_WIN (no LOSS/HALF_LOSS) → HALF_WIN', () => {
    it('HALF_WIN + WIN + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('WIN'), sel('WIN')])).toBe('HALF_WIN');
    });
    it('HALF_WIN + VOID + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('VOID'), sel('WIN')])).toBe('HALF_WIN');
    });
  });

  describe('MULTIPLE — WIN with VOIDs/CANCELLED → WIN', () => {
    it('all WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('WIN'), sel('WIN')])).toBe('WIN');
    });
    it('WIN + VOID + VOID', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('VOID'), sel('VOID')])).toBe('WIN');
    });
    it('WIN + CANCELLED + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('CANCELLED'), sel('WIN')])).toBe('WIN');
    });
  });

  describe('MULTIPLE — all VOID/CANCELLED (no WIN) → VOID', () => {
    it('all VOID', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('VOID'), sel('VOID'), sel('VOID')])).toBe('VOID');
    });
    it('VOID + CANCELLED', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('VOID'), sel('CANCELLED')])).toBe('VOID');
    });
  });

  describe('SYSTEM bet — same priority rules as MULTIPLE', () => {
    it('all WIN → WIN', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('WIN'), sel('WIN'), sel('WIN')])).toBe('WIN');
    });
    it('any LOSS → LOSS', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('LOSS'), sel('WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('any HALF_LOSS (no LOSS) → HALF_LOSS', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('HALF_LOSS'), sel('WIN'), sel('WIN')])).toBe('HALF_LOSS');
    });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd bet-tracker && npm test -- --testPathPattern=bet-result-computation --runInBand --silent
```

Expected: FAIL — `Cannot find module '...bet-result-computation'`

- [ ] **Step 3: Implement `bet-result-computation.ts`**

Create `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-result-computation.ts`:

```typescript
type SelectionResult = { result: string };

const BetResultComputation = {
  // Derives the overall bet result from its selections based on bet type
  compute(betType: string, selections: SelectionResult[]): string {
    if (betType === 'SINGLE') return selections[0].result;
    return this._computeFromMultiple(selections.map(s => s.result));
  },

  // Applies priority rules to derive result for MULTIPLE and SYSTEM bets
  _computeFromMultiple(results: string[]): string {
    if (results.every(r => r === 'CANCELLED')) return 'VOID';
    if (results.some(r => r === 'LOSS'))      return 'LOSS';
    if (results.some(r => r === 'HALF_LOSS')) return 'HALF_LOSS';
    if (results.some(r => r === 'HALF_WIN'))  return 'HALF_WIN';
    const decisive = results.filter(r => r !== 'VOID' && r !== 'CANCELLED');
    if (decisive.length === 0) return 'VOID';
    return 'WIN';
  },
};

export default BetResultComputation;
```

- [ ] **Step 4: Run to verify all tests pass**

```bash
cd bet-tracker && npm test -- --testPathPattern=bet-result-computation --runInBand --silent
```

Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts
git add bet-tracker/srv/services/bet-tracker-service/business-rules/bet-result-computation.ts
git commit -m "feat: add bet result computation engine with unit tests"
```

---

## Task 4: BetSettlementValidation (TDD)

**Files:**
- Create: `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts`
- Create: `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`

- [ ] **Step 1: Write the failing unit test**

Create `bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts`:

```typescript
import { describe, it, expect } from '@jest/globals';
import BetSettlementValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation';
import { ErrorBetNotFound } from '../../../../../srv/services/bet-tracker-service/common/errors/error-bet-not-found';
import { ErrorBetAlreadySettled } from '../../../../../srv/services/bet-tracker-service/common/errors/error-bet-already-settled';
import { ErrorInvalidSelectionIds } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-selection-ids';
import { ErrorPendingSelectionResult } from '../../../../../srv/services/bet-tracker-service/common/errors/error-pending-selection-result';
import { BET_RESPONSE_MESSAGES } from '../../../../../srv/services/bet-tracker-service/common/response-messages';

const PENDING_BET = {
  result: 'PENDING',
  selections: [{ ID: 'sel-1' }, { ID: 'sel-2' }],
};

const VALID_PAYLOAD = [
  { id: 'sel-1', result: 'WIN' },
  { id: 'sel-2', result: 'WIN' },
];

describe('BetSettlementValidation', () => {
  describe('validate — bet not found', () => {
    it('throws ErrorBetNotFound when bet is null', () => {
      expect(() => BetSettlementValidation.validate('some-id', VALID_PAYLOAD, null)).toThrow(ErrorBetNotFound);
    });

    it('error message matches BET_NOT_FOUND constant', () => {
      expect(() => BetSettlementValidation.validate('some-id', VALID_PAYLOAD, null))
        .toThrow(BET_RESPONSE_MESSAGES.BET_NOT_FOUND);
    });
  });

  describe('validate — bet already settled', () => {
    it.each(['WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED'])(
      'throws ErrorBetAlreadySettled when result is %s',
      (result) => {
        const settledBet = { ...PENDING_BET, result };
        expect(() => BetSettlementValidation.validate('id', VALID_PAYLOAD, settledBet))
          .toThrow(ErrorBetAlreadySettled);
      }
    );

    it('does not throw for PENDING bet with valid payload', () => {
      expect(() => BetSettlementValidation.validate('id', VALID_PAYLOAD, PENDING_BET)).not.toThrow();
    });

    it('error message matches BET_ALREADY_SETTLED constant', () => {
      const settledBet = { ...PENDING_BET, result: 'WIN' };
      expect(() => BetSettlementValidation.validate('id', VALID_PAYLOAD, settledBet))
        .toThrow(BET_RESPONSE_MESSAGES.BET_ALREADY_SETTLED);
    });
  });

  describe('validate — selection ID mismatch', () => {
    it('throws ErrorInvalidSelectionIds when payload has an extra unknown ID', () => {
      const payload = [...VALID_PAYLOAD, { id: 'sel-EXTRA', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorInvalidSelectionIds);
    });

    it('throws ErrorInvalidSelectionIds when payload is missing a selection ID', () => {
      const payload = [{ id: 'sel-1', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorInvalidSelectionIds);
    });

    it('throws ErrorInvalidSelectionIds for empty selections array', () => {
      expect(() => BetSettlementValidation.validate('id', [], PENDING_BET))
        .toThrow(ErrorInvalidSelectionIds);
    });

    it('passes when payload IDs exactly match the bet selections', () => {
      expect(() => BetSettlementValidation.validate('id', VALID_PAYLOAD, PENDING_BET)).not.toThrow();
    });

    it('error message matches INVALID_SELECTION_IDS constant', () => {
      expect(() => BetSettlementValidation.validate('id', [], PENDING_BET))
        .toThrow(BET_RESPONSE_MESSAGES.INVALID_SELECTION_IDS);
    });
  });

  describe('validate — PENDING result in payload', () => {
    it('throws ErrorPendingSelectionResult when any selection has result PENDING', () => {
      const payload = [{ id: 'sel-1', result: 'WIN' }, { id: 'sel-2', result: 'PENDING' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorPendingSelectionResult);
    });

    it('passes when all selections have non-PENDING results', () => {
      expect(() => BetSettlementValidation.validate('id', VALID_PAYLOAD, PENDING_BET)).not.toThrow();
    });

    it('error message matches SELECTION_RESULT_CANNOT_BE_PENDING constant', () => {
      const payload = [{ id: 'sel-1', result: 'PENDING' }, { id: 'sel-2', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(BET_RESPONSE_MESSAGES.SELECTION_RESULT_CANNOT_BE_PENDING);
    });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
cd bet-tracker && npm test -- --testPathPattern=bet-settlement-validation --runInBand --silent
```

Expected: FAIL — `Cannot find module '...bet-settlement-validation'`

- [ ] **Step 3: Implement `bet-settlement-validation.ts`**

Create `bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts`:

```typescript
import { ErrorBetNotFound } from '../common/errors/error-bet-not-found';
import { ErrorBetAlreadySettled } from '../common/errors/error-bet-already-settled';
import { ErrorInvalidSelectionIds } from '../common/errors/error-invalid-selection-ids';
import { ErrorPendingSelectionResult } from '../common/errors/error-pending-selection-result';

type SelectionPayloadItem = { id: string; result: string };
type BetWithSelections = { result: string; selections: Array<{ ID: string }> };

const BetSettlementValidation = {
  // Validates all preconditions before settling; throws on first violation
  validate(betId: string, payload: SelectionPayloadItem[], bet: BetWithSelections | null): void {
    this._validateBetExists(bet);
    this._validateBetIsPending(bet!);
    this._validateSelectionIds(payload, bet!);
    this._validateNoSelectionIsPending(payload);
  },

  // Throws if no bet was found for the given ID
  _validateBetExists(bet: BetWithSelections | null): void {
    if (!bet) throw new ErrorBetNotFound();
  },

  // Throws if the bet result is not PENDING (already settled)
  _validateBetIsPending(bet: BetWithSelections): void {
    if (bet.result !== 'PENDING') throw new ErrorBetAlreadySettled();
  },

  // Throws if payload IDs don't exactly match the bet's selection IDs
  _validateSelectionIds(payload: SelectionPayloadItem[], bet: BetWithSelections): void {
    const betIds     = new Set(bet.selections.map(s => s.ID));
    const payloadIds = new Set(payload.map(s => s.id));
    const match = betIds.size === payloadIds.size && [...betIds].every(id => payloadIds.has(id));
    if (!match) throw new ErrorInvalidSelectionIds();
  },

  // Throws if any selection in the payload carries result PENDING
  _validateNoSelectionIsPending(payload: SelectionPayloadItem[]): void {
    if (payload.some(s => s.result === 'PENDING')) throw new ErrorPendingSelectionResult();
  },
};

export default BetSettlementValidation;
```

- [ ] **Step 4: Run to verify all tests pass**

```bash
cd bet-tracker && npm test -- --testPathPattern=bet-settlement-validation --runInBand --silent
```

Expected: PASS — all tests green

- [ ] **Step 5: Commit**

```bash
git add bet-tracker/test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts
git add bet-tracker/srv/services/bet-tracker-service/business-rules/bet-settlement-validation.ts
git commit -m "feat: add bet settlement validation with unit tests"
```

---

## Task 5: Repository Additions

**Files:**
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/bet.repository.ts`
- Modify: `bet-tracker/srv/services/bet-tracker-service/repositories/selection.repository.ts`

- [ ] **Step 1: Add `getBetWithSelections` and `settleBet` to `bet.repository.ts`**

```typescript
const BetRepository = {
  // Inserts a new bet and returns its generated ID
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [{ ID }] = await INSERT.into('bettracker.Bets').entries(data);
    return ID;
  },

  // Fetches a single bet by ID
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from('bettracker.Bets').where({ ID: id });
  },

  // Fetches a bet with its selections array; returns null if not found
  async getBetWithSelections(id: string): Promise<any | null> {
    const bet = await SELECT.one.from('bettracker.Bets').where({ ID: id }) || null;
    if (!bet) return null;
    const selections = await SELECT.from('bettracker.Selections').where({ bet_ID: id }) || [];
    return { ...bet, selections };
  },

  // Updates a bet's result and settledAt timestamp
  async settleBet(id: string, result: string, settledAt: string): Promise<void> {
    await UPDATE('bettracker.Bets').set({ result, settledAt }).where({ ID: id });
  },
};

export { BetRepository };
```

- [ ] **Step 2: Add `updateSelectionResults` to `selection.repository.ts`**

```typescript
type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sport: string;
  marketType: string;
  pick: string;
  odds: number;
};

type SelectionResultUpdate = { id: string; result: string };

const SelectionRepository = {
  // Inserts multiple selections linked to a bet
  async createSelections(selections: SelectionInput[], betID: string): Promise<void> {
    await INSERT.into('bettracker.Selections').entries(
      selections.map(s => ({
        bet_ID         : betID,
        match_ID       : s.matchID       ?? null,
        competition_ID : s.competitionID ?? null,
        description    : s.description   ?? null,
        sport          : s.sport,
        marketType     : s.marketType,
        pick           : s.pick,
        odds           : s.odds,
      }))
    );
  },

  // Updates the result field for each selection in the provided list
  async updateSelectionResults(updates: SelectionResultUpdate[]): Promise<void> {
    for (const { id, result } of updates) {
      await UPDATE('bettracker.Selections').set({ result }).where({ ID: id });
    }
  },
};

export { SelectionRepository };
```

- [ ] **Step 3: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/repositories/bet.repository.ts
git add bet-tracker/srv/services/bet-tracker-service/repositories/selection.repository.ts
git commit -m "feat: add getBetWithSelections, settleBet, and updateSelectionResults to repositories"
```

---

## Task 6: Handler + Service Registration

**Files:**
- Create: `bet-tracker/srv/services/bet-tracker-service/handler/on/update-bet-result.handler.ts`
- Modify: `bet-tracker/srv/user-service.ts`

- [ ] **Step 1: Create `update-bet-result.handler.ts`**

```typescript
import BetSettlementValidation from '../../business-rules/bet-settlement-validation';
import BetResultComputation from '../../business-rules/bet-result-computation';
import { BetRepository } from '../../repositories/bet.repository';
import { SelectionRepository } from '../../repositories/selection.repository';

type SelectionUpdate = { id: string; result: string };

const OnUpdateBetResultHandler = {
  // Validates selections, computes bet result, persists all updates, returns the settled bet
  async settle(betId: string, selections: SelectionUpdate[]): Promise<unknown> {
    const bet = await BetRepository.getBetWithSelections(betId);
    BetSettlementValidation.validate(betId, selections, bet);
    const result = BetResultComputation.compute((bet as any).betType, selections);
    await SelectionRepository.updateSelectionResults(selections);
    await BetRepository.settleBet(betId, result, new Date().toISOString());
    return BetRepository.getBetById(betId);
  },
};

export default OnUpdateBetResultHandler;
```

- [ ] **Step 2: Register the action hook in `srv/user-service.ts`**

```typescript
import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';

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
};
```

- [ ] **Step 3: Commit**

```bash
git add bet-tracker/srv/services/bet-tracker-service/handler/on/update-bet-result.handler.ts
git add bet-tracker/srv/user-service.ts
git commit -m "feat: add updateBetResult handler and register action hook"
```

---

## Task 7: Integration Tests

**Files:**
- Create: `bet-tracker/test/integration/bet-settlement.test.ts`

- [ ] **Step 1: Write the integration test**

Create `bet-tracker/test/integration/bet-settlement.test.ts`:

```typescript
import { describe, expect, it, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const SETTLE_ACTION = '/odata/v4/bet-tracker/updateBetResult';
const CREATE_ACTION = '/odata/v4/bet-tracker/createBet';

// Seed data: PENDING bets
const SINGLE_PENDING_BET_ID = '88888888-0000-0000-0000-000000000004';
const SINGLE_PENDING_SEL_ID = '99999999-0000-0000-0000-000000000005';

// Seed data: already-settled bet (result = WIN)
const ALREADY_SETTLED_BET_ID = '88888888-0000-0000-0000-000000000001';

// Master data for creating new test bets
const USER_ID      = '55555555-0000-0000-0000-000000000001';
const BANKROLL_ID  = '77777777-0000-0000-0000-000000000001';
const TIPSTER_ID   = '33333333-0000-0000-0000-000000000001';
const BOOKMAKER_ID = '44444444-0000-0000-0000-000000000001';
const MATCH_ID_1   = '66666666-0000-0000-0000-000000000001';
const MATCH_ID_2   = '66666666-0000-0000-0000-000000000002';
const MATCH_ID_3   = '66666666-0000-0000-0000-000000000003';

describe('updateBetResult action', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  // Returns all selection IDs for a bet via OData expand
  async function getSelectionIds(betId: string): Promise<string[]> {
    const { data } = await srv.GET(`/odata/v4/bet-tracker/Bets('${betId}')?$expand=selections`);
    return data.selections.map((s: any) => s.ID);
  }

  // Creates a fresh 3-selection MULTIPLE bet and returns its ID + selection IDs
  async function createMultipleBet(): Promise<{ betId: string; selIds: string[] }> {
    const { data } = await srv.POST(CREATE_ACTION, {
      userID: USER_ID, bankrollID: BANKROLL_ID, tipsterID: TIPSTER_ID, bookmakerID: BOOKMAKER_ID,
      betType: 'MULTIPLE', betDirection: 'BACK', stake: 30, placedAt: '2026-05-18T10:00:00Z',
      selections: [
        { matchID: MATCH_ID_1, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team A', odds: 2.00 },
        { matchID: MATCH_ID_2, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team B', odds: 2.10 },
        { matchID: MATCH_ID_3, sport: 'Futebol', marketType: 'Match Winner', pick: 'Team C', odds: 1.75 },
      ],
    });
    const selIds = await getSelectionIds(data.ID);
    return { betId: data.ID, selIds };
  }

  describe('SINGLE bet — all result mappings', () => {
    it.each([
      ['WIN',       'WIN'      ],
      ['LOSS',      'LOSS'     ],
      ['VOID',      'VOID'     ],
      ['HALF_WIN',  'HALF_WIN' ],
      ['HALF_LOSS', 'HALF_LOSS'],
      ['CANCELLED', 'CANCELLED'],
    ])('selection %s → bet result %s', async (selResult, expected) => {
      const { status, data } = await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: selResult }],
      });

      expect(status).toBe(200);
      expect(data.result).toBe(expected);
      expect(data.settledAt).not.toBeNull();
    });
  });

  describe('SINGLE bet — settledAt is a recent timestamp', () => {
    it('settledAt falls between before and after the call', async () => {
      const before = new Date();
      const { data } = await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
      });
      const after = new Date();

      const settled = new Date(data.settledAt);
      expect(settled.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(settled.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe('SINGLE bet — selection result is persisted', () => {
    it('stores selection result WIN on the Selections record', async () => {
      await srv.POST(SETTLE_ACTION, {
        betId: SINGLE_PENDING_BET_ID,
        selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
      });

      const { data } = await srv.GET(`/odata/v4/bet-tracker/Selections('${SINGLE_PENDING_SEL_ID}')`);
      expect(data.result).toBe('WIN');
    });
  });

  describe('MULTIPLE bet — result derivation', () => {
    it.each([
      ['all WIN',              ['WIN',       'WIN',       'WIN'      ], 'WIN'      ],
      ['one LOSS rest WIN',    ['LOSS',      'WIN',       'WIN'      ], 'LOSS'     ],
      ['LOSS + VOID',          ['LOSS',      'VOID',      'WIN'      ], 'LOSS'     ],
      ['one VOID rest WIN',    ['WIN',       'VOID',      'WIN'      ], 'WIN'      ],
      ['all VOID',             ['VOID',      'VOID',      'VOID'     ], 'VOID'     ],
      ['all CANCELLED',        ['CANCELLED', 'CANCELLED', 'CANCELLED'], 'VOID'     ],
      ['VOID + CANCELLED',     ['VOID',      'CANCELLED', 'VOID'     ], 'VOID'     ],
      ['HALF_WIN rest WIN',    ['HALF_WIN',  'WIN',       'WIN'      ], 'HALF_WIN' ],
      ['HALF_LOSS rest WIN',   ['HALF_LOSS', 'WIN',       'WIN'      ], 'HALF_LOSS'],
      ['HALF_WIN + HALF_LOSS', ['HALF_WIN',  'HALF_LOSS', 'WIN'      ], 'HALF_LOSS'],
      ['HALF_WIN + VOID + WIN',['HALF_WIN',  'VOID',      'WIN'      ], 'HALF_WIN' ],
    ])('%s → %s', async (_, selResults, expected) => {
      const { betId, selIds } = await createMultipleBet();

      const { status, data } = await srv.POST(SETTLE_ACTION, {
        betId,
        selections: selIds.map((id, i) => ({ id, result: selResults[i] })),
      });

      expect(status).toBe(200);
      expect(data.result).toBe(expected);
      expect(data.settledAt).not.toBeNull();
    });
  });

  describe('error cases', () => {
    it('404 when betId does not exist', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: '00000000-0000-0000-0000-000000000000',
          selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'WIN' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(404);
    });

    it('422 when bet is already settled', async () => {
      const selIds = await getSelectionIds(ALREADY_SETTLED_BET_ID);
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: ALREADY_SETTLED_BET_ID,
          selections: selIds.map(id => ({ id, result: 'WIN' })),
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when payload includes an extra unknown selection ID', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: SINGLE_PENDING_BET_ID,
          selections: [
            { id: SINGLE_PENDING_SEL_ID,                     result: 'WIN' },
            { id: '00000000-dead-beef-0000-000000000000',     result: 'WIN' },
          ],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when a selection ID is missing from the payload', async () => {
      const { betId } = await createMultipleBet();
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, { betId, selections: [] });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });

    it('422 when any selection result is PENDING', async () => {
      let err: any;
      try {
        await srv.POST(SETTLE_ACTION, {
          betId: SINGLE_PENDING_BET_ID,
          selections: [{ id: SINGLE_PENDING_SEL_ID, result: 'PENDING' }],
        });
      } catch (e: any) { err = e; }

      expect(err.status).toBe(422);
    });
  });
});
```

- [ ] **Step 2: Run the full test suite to verify all tests pass**

```bash
cd bet-tracker && npm test -- --runInBand --silent
```

Expected output:
```
PASS test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts
PASS test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts
PASS test/integration/bet-creation.test.ts
PASS test/integration/bet-settlement.test.ts
```

All suites green, no regressions in `bet-creation` tests.

- [ ] **Step 3: Commit**

```bash
git add bet-tracker/test/integration/bet-settlement.test.ts
git commit -m "feat: add integration tests for bet settlement"
```
