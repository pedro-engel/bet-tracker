# Bet Settlement — `updateBetResult` Design

**Date:** 2026-05-18  
**Status:** Approved  
**Scope:** `bet-tracker` CAP service

---

## 1. Goal

Provide an `updateBetResult` action that:
- Receives all selection results for a bet in a single call
- Derives the overall bet result automatically from the selection results
- Sets `settledAt` to the current timestamp
- Prevents re-settlement and direct PATCH of `Bets.result` / `Bets.settledAt`

Master data (Tipsters, Bookmakers, Teams, Competitions, Matches) uses existing OData CRUD — no new endpoints needed.

---

## 2. Schema Changes

### `db/schema.cds`

Add `result` field to `Selections`:

```cds
entity Selections : cuid {
  // ... existing fields ...
  result : BetResult default 'PENDING';   // ← new
}
```

### `srv/user-service.cds`

Protect `Bets.result` and `Bets.settledAt` from direct PATCH. Add the new action.

```cds
entity Bets as projection on db.Bets {
  *,
  @readonly result,
  @readonly settledAt
};

action updateBetResult(
  betId      : UUID,
  selections : many {
    id     : UUID;
    result : db.BetResult;
  }
) returns Bets;
```

### `test/data/bettracker-Selections.csv`

Add `result` column with empty value (defaults to PENDING) for all existing rows.

---

## 3. Layered Architecture

```
srv/user-service.ts
  └─ srv.on('updateBetResult', ...)
       └─ handler/on/update-bet-result.handler.ts       ← orchestrates
            ├─ business-rules/bet-settlement-validation.ts   ← throws on bad input
            ├─ business-rules/bet-result-computation.ts      ← derives BetResult
            ├─ repositories/selection.repository.ts          ← updateSelectionResults()
            └─ repositories/bet.repository.ts               ← settleBet(), getBetWithSelections()
```

New files under `srv/services/bet-tracker-service/`:

| File | Responsibility |
|---|---|
| `handler/on/update-bet-result.handler.ts` | Orchestrates: validate → compute → persist → return |
| `business-rules/bet-settlement-validation.ts` | Throws errors for invalid input |
| `business-rules/bet-result-computation.ts` | Pure function: selection results → BetResult |
| `common/errors/error-bet-not-found.ts` | 404 |
| `common/errors/error-bet-already-settled.ts` | 422 |
| `common/errors/error-invalid-selection-ids.ts` | 422 |
| `common/errors/error-pending-selection-result.ts` | 422 |

New constants added to `common/response-messages.ts`.

---

## 4. Validation (`bet-settlement-validation.ts`)

Rules evaluated in order:

1. `betId` resolves to an existing bet → else `ErrorBetNotFound` (404)
2. `bet.result === 'PENDING'` → else `ErrorBetAlreadySettled` (422)
3. The set of `selection.id` values in the payload equals exactly the set of IDs on the bet (no extras, no missing) → else `ErrorInvalidSelectionIds` (422)
4. No selection in the payload carries `result: 'PENDING'` → else `ErrorPendingSelectionResult` (422)

---

## 5. Computation Engine (`bet-result-computation.ts`)

Pure function: `compute(betType, selectionResults[]) → BetResult`

### SINGLE bet
Direct mapping: bet result = the single selection's result.

### MULTIPLE bet — priority table (first match wins)

| Priority | Condition | Bet Result |
|---|---|---|
| 1 | All CANCELLED | VOID |
| 2 | Any LOSS | LOSS |
| 3 | Any HALF_LOSS (no LOSS) | HALF_LOSS |
| 4 | Any HALF_WIN (no LOSS, no HALF_LOSS) | HALF_WIN |
| 5 | At least one WIN, rest VOID/CANCELLED | WIN |
| 6 | All VOID/CANCELLED (≥1 VOID) | VOID |

### SYSTEM bet
Same rules as MULTIPLE. Full combinatorial payout logic (e.g., 2/3 Trixie) is deferred — the schema has no `systemSize` field and cannot compute it today.

---

## 6. Handler Flow (`update-bet-result.handler.ts`)

```typescript
async settle(betId, selectionPayload):
  1. existingBet = BetRepository.getBetWithSelections(betId)
  2. BetSettlementValidation.validate(betId, selectionPayload, existingBet)
  3. derivedResult = BetResultComputation.compute(existingBet.betType, selectionPayload)
  4. SelectionRepository.updateSelectionResults(selectionPayload)
  5. BetRepository.settleBet(betId, derivedResult, now())
  6. return BetRepository.getBetWithSelections(betId)
```

---

## 7. Tests  ← PRIMARY FOCUS

### 7.1 Seed Data Reference

Reused from `test/data/`:

| Constant | ID | Type | Selections | State |
|---|---|---|---|---|
| `SINGLE_PENDING_BET_ID` | `88888888-...-0004` | SINGLE | `[SEL_5]` | PENDING |
| `TOURNAMENT_PENDING_BET_ID` | `88888888-...-0006` | SINGLE | `[SEL_9]` | PENDING |
| `MULTIPLE_PENDING_BET_ID` | `88888888-...-0007` | MULTIPLE | `[SEL_10, SEL_11]` | PENDING |
| `SYSTEM_PENDING_BET_ID` | `88888888-...-0005` | SYSTEM | `[SEL_6, SEL_7, SEL_8]` | PENDING |
| `ALREADY_SETTLED_BET_ID` | `88888888-...-0001` | SINGLE | `[SEL_1]` | WIN (settled) |

For MULTIPLE/SYSTEM tests that need specific per-selection result combinations not covered by seed data, create a fresh bet via `createBet` in the test body.

---

### 7.2 Integration Tests (`test/integration/bet-settlement.test.ts`)

```
ACTION = '/odata/v4/bet-tracker/updateBetResult'
```

`beforeEach`: `srv.data.reset()`

#### Happy Path — SINGLE bet results

| Test | Selection result | Expected bet result | settledAt |
|---|---|---|---|
| SINGLE → WIN | WIN | WIN | set (not null) |
| SINGLE → LOSS | LOSS | LOSS | set |
| SINGLE → VOID | VOID | VOID | set |
| SINGLE → HALF_WIN | HALF_WIN | HALF_WIN | set |
| SINGLE → HALF_LOSS | HALF_LOSS | HALF_LOSS | set |
| SINGLE → CANCELLED | CANCELLED | CANCELLED | set |

For each: call `updateBetResult` with `SINGLE_PENDING_BET_ID`, provide `[{ id: SEL_5, result: X }]`. Assert `status === 200`, `data.result === expected`, `data.settledAt !== null`.  
After settling, re-fetch via `GET /Bets(id)?$expand=selections` and assert both the bet result and the individual selection result are persisted.

#### Happy Path — MULTIPLE bet result derivation

For all MULTIPLE tests: create a fresh 3-selection MULTIPLE bet via `createBet` in the test body, capture the returned selection IDs.

| Test | Selection results | Expected bet result |
|---|---|---|
| All WIN | [WIN, WIN, WIN] | WIN |
| One LOSS, rest WIN | [LOSS, WIN, WIN] | LOSS |
| One LOSS + one VOID | [LOSS, VOID, WIN] | LOSS (LOSS takes priority) |
| One VOID, rest WIN | [WIN, VOID, WIN] | WIN |
| All VOID | [VOID, VOID, VOID] | VOID |
| All CANCELLED | [CANCELLED, CANCELLED, CANCELLED] | VOID |
| Mixed VOID + CANCELLED | [VOID, CANCELLED, VOID] | VOID |
| One HALF_WIN, rest WIN | [HALF_WIN, WIN, WIN] | HALF_WIN |
| One HALF_LOSS, rest WIN | [HALF_LOSS, WIN, WIN] | HALF_LOSS |
| HALF_WIN + HALF_LOSS, rest WIN | [HALF_WIN, HALF_LOSS, WIN] | HALF_LOSS (HALF_LOSS > HALF_WIN) |
| One HALF_WIN, one VOID, one WIN | [HALF_WIN, VOID, WIN] | HALF_WIN |

For each: assert `status === 200`, `data.result === expected`, `data.settledAt` is a valid ISO timestamp.

#### Happy Path — `settledAt` timestamp

Use `SINGLE_PENDING_BET_ID`. Record `before = new Date()`, call the action, record `after = new Date()`.  
Assert `new Date(data.settledAt) >= before` and `new Date(data.settledAt) <= after`.

#### Error Paths

| Test | Input | Expected status | Expected error check |
|---|---|---|---|
| Unknown betId | random UUID | 404 | `error.response.status === 404` |
| Bet already settled | `ALREADY_SETTLED_BET_ID` | 422 | `error.response.status === 422` |
| Extra selection ID in payload | valid betId + one extra unknown UUID | 422 | status 422 |
| Missing selection ID in payload | valid betId + fewer IDs than the bet has | 422 | status 422 |
| PENDING in payload | `SINGLE_PENDING_BET_ID`, `result: 'PENDING'` | 422 | status 422 |
| Empty selections array | `SINGLE_PENDING_BET_ID`, `selections: []` | 422 | status 422 |

For errors: use `try/catch`, assert on `error.response?.status`.

---

### 7.3 Unit Tests — `bet-result-computation.test.ts`

Location: `test/unit/services/bet-tracker-service/business-rules/bet-result-computation.test.ts`

Import: `BetResultComputation` directly. No mocks. Fixed data only.

#### SINGLE — all result mappings

```
describe('SINGLE bet', () => {
  it.each([
    ['WIN',       'WIN'],
    ['LOSS',      'LOSS'],
    ['VOID',      'VOID'],
    ['HALF_WIN',  'HALF_WIN'],
    ['HALF_LOSS', 'HALF_LOSS'],
    ['CANCELLED', 'CANCELLED'],   // CANCELLED stays CANCELLED for SINGLE; MULTIPLE converts all-CANCELLED to VOID
  ])('selection %s → bet %s', (selResult, expected) => {
    expect(BetResultComputation.compute('SINGLE', [{ result: selResult }])).toBe(expected);
  });
});
```

#### MULTIPLE — each priority rule with fixed 3-selection data

```
describe('MULTIPLE bet', () => {
  describe('all CANCELLED → VOID', () => { ... });
  describe('any LOSS → LOSS', () => {
    it('single LOSS among WINs');
    it('LOSS + VOID still LOSS');
    it('LOSS + HALF_WIN still LOSS');
    it('LOSS + HALF_LOSS still LOSS');
  });
  describe('any HALF_LOSS (no LOSS) → HALF_LOSS', () => {
    it('HALF_LOSS + WIN + WIN');
    it('HALF_LOSS + VOID + WIN');
    it('HALF_WIN + HALF_LOSS → HALF_LOSS');
  });
  describe('any HALF_WIN (no LOSS/HALF_LOSS) → HALF_WIN', () => {
    it('HALF_WIN + WIN + WIN');
    it('HALF_WIN + VOID + WIN');
  });
  describe('WIN with VOIDs → WIN', () => {
    it('WIN + VOID + VOID');
    it('WIN + CANCELLED + WIN');
    it('WIN + WIN + WIN');
  });
  describe('all VOID/CANCELLED (no WIN) → VOID', () => {
    it('VOID + VOID + VOID');
    it('VOID + CANCELLED');
  });
});
```

All assertions: `expect(result).toBe('EXPECTED_CONSTANT')`.

---

### 7.4 Unit Tests — `bet-settlement-validation.test.ts`

Location: `test/unit/services/bet-tracker-service/business-rules/bet-settlement-validation.test.ts`

Uses `jest.mock` for `BetRepository`. `jest.clearAllMocks()` in `beforeEach`.

```
describe('BetSettlementValidation', () => {

  describe('validate — bet not found', () => {
    it('throws ErrorBetNotFound when repository returns null');
    it('does NOT call further validation when bet not found');
  });

  describe('validate — bet already settled', () => {
    it('throws ErrorBetAlreadySettled when bet.result is WIN');
    it('throws ErrorBetAlreadySettled when bet.result is LOSS');
    it('throws ErrorBetAlreadySettled when bet.result is VOID');
    it('does NOT throw for PENDING bet');
  });

  describe('validate — selection ID mismatch', () => {
    it('throws ErrorInvalidSelectionIds when payload has extra unknown ID');
    it('throws ErrorInvalidSelectionIds when payload is missing a selection ID');
    it('throws ErrorInvalidSelectionIds for empty selections array');
    it('passes when IDs exactly match');
  });

  describe('validate — PENDING result in payload', () => {
    it('throws ErrorPendingSelectionResult when any selection has result PENDING');
    it('passes when all selections have non-PENDING results');
  });

});
```

Each error test: assert `expect(() => ...).toThrow(ErrorXxx)` and verify `error.message === BET_RESPONSE_MESSAGES.XXX`.  
Each downstream call suppressed test: assert mock was NOT called after an early throw.

---

## 8. Response Messages (additions to `response-messages.ts`)

```typescript
BET_NOT_FOUND:                    'Bet not found',
BET_ALREADY_SETTLED:              'Bet has already been settled',
INVALID_SELECTION_IDS:            'Selection IDs do not match the bet\'s selections',
SELECTION_RESULT_CANNOT_BE_PENDING: 'Selection result cannot be PENDING',
```

---

## 9. Out of Scope

- SYSTEM bet combinatorial payout (needs `systemSize` schema field — future enhancement)
- Manual override of `Bets.result` (never allowed by design)
- Bulk settlement of multiple bets in one call
- Master data CRUD — already available via standard OData
