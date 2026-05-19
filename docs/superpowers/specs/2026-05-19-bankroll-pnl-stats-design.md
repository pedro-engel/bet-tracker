# Bankroll P&L Stats — Design Spec

**Date:** 2026-05-19  
**Feature:** Bankroll profit/loss and performance statistics via a bound OData function

---

## Overview

Expose a `getBankrollStats` bound function on the `Bankrolls` entity that returns a fully computed P&L and performance summary for a single bankroll, including dimensional breakdowns by tipster and bookmaker.

---

## API

**Endpoint:**
```
GET /odata/v4/bet-tracker/Bankrolls(id)/BetTrackerService.getBankrollStats()
```

No parameters — the bankroll ID is taken from the entity key in the URL.

---

## Return Shape

### `BankrollStats` (top-level type)

| Field | Type | Description |
|---|---|---|
| `bankrollID` | UUID | Identity |
| `bankrollName` | String | Identity |
| `currency` | String | e.g. `BRL` |
| `totalBets` | Integer | All bets (including PENDING) |
| `settledBets` | Integer | Non-PENDING bets |
| `pendingBets` | Integer | PENDING bets |
| `wins` | Integer | WIN results |
| `losses` | Integer | LOSS results |
| `halfWins` | Integer | HALF_WIN results |
| `halfLosses` | Integer | HALF_LOSS results |
| `voids` | Integer | VOID results |
| `cancelled` | Integer | CANCELLED results |
| `totalStaked` | Decimal(10,2) | Sum of stake for all non-PENDING bets |
| `totalReturned` | Decimal(10,2) | Sum of returned amounts |
| `profit` | Decimal(10,2) | `totalReturned − totalStaked` |
| `roi` | Decimal(10,4) | `profit / totalStaked × 100`; 0 if no staked bets |
| `winRate` | Decimal(10,4) | `wins / (wins + losses + halfWins + halfLosses)`; 0 if no decisive results |
| `averageOdds` | Decimal(10,4) | Mean `totalOdds` across settled bets; 0 if none |
| `byTipster` | `TipsterStats[]` | Per-tipster slice |
| `byBookmaker` | `BookmakerStats[]` | Per-bookmaker slice |

### `TipsterStats` / `BookmakerStats`

| Field | Type |
|---|---|
| `id` | UUID |
| `name` | String |
| `totalBets` | Integer |
| `wins` | Integer |
| `losses` | Integer |
| `halfWins` | Integer |
| `halfLosses` | Integer |
| `voids` | Integer |
| `cancelled` | Integer |
| `totalStaked` | Decimal(10,2) |
| `totalReturned` | Decimal(10,2) |
| `profit` | Decimal(10,2) |
| `roi` | Decimal(10,4) |
| `winRate` | Decimal(10,4) |

---

## P&L Calculation Logic

For each non-PENDING bet, profit and returned amount are computed from `stake` and `totalOdds`:

| Result | Profit | Returned |
|---|---|---|
| WIN | `stake × (totalOdds − 1)` | `stake × totalOdds` |
| LOSS | `−stake` | `0` |
| HALF_WIN | `(stake/2) × (totalOdds − 1)` | `(stake/2) × totalOdds + stake/2` |
| HALF_LOSS | `−(stake/2)` | `stake/2` |
| VOID | `0` | `stake` |
| CANCELLED | `0` | `stake` |
| PENDING | excluded from all calculations | — |

**VOID and CANCELLED** bets count toward `totalStaked` (stake is returned, profit is zero — drags ROI).

**Dimensional grouping:** the same formulas apply per `tipster_ID` and per `bookmaker_ID`. Bets where either is `null` are grouped under an `"Unknown"` entry.

---

## Architecture & Layers

```
user-service.ts
  └─ registers srv.on('getBankrollStats', Bankrolls, ...)

handler/on/get-bankroll-stats.handler.ts       ← new
  └─ calls BankrollRepository.getBankrollWithBets()
     → passes to BankrollStats.compute()
     → returns result

business-rules/bankroll-stats.ts               ← new
  └─ pure TypeScript computation
     groups bets by tipster and bookmaker
     applies P&L formulas
     builds and returns BankrollStats object

repositories/bankroll.repository.ts            ← new
  └─ getBankrollWithBets(bankrollID):
       SELECT Bankroll + all Bets (joined with Tipster.name, Bookmaker.name)
```

CDS additions to `user-service.cds`:
- Types: `BankrollStats`, `TipsterStats`, `BookmakerStats`
- Bound function on `Bankrolls` entity: `function getBankrollStats() returns BankrollStats`

---

## Error Handling

| Case | Behaviour |
|---|---|
| Bankroll not found | `ErrorBankrollNotFound` — HTTP 404, message in `response-messages.ts` |
| Bankroll exists, no settled bets | Returns `BankrollStats` with all numeric fields as `0`, empty arrays |
| `totalStaked = 0` (all PENDING or no bets) | `roi` = `0` (division-by-zero guard) |
| No decisive results (all VOID/CANCELLED) | `winRate` = `0` (division-by-zero guard) |
| `tipster_ID` or `bookmaker_ID` is `null` | Grouped under `{ id: null, name: "Unknown" }` entry |

---

## Testing

### HTTP Tests (`test/http/bankroll-stats.http`)

Manual smoke tests using VS Code REST Client, following the same pattern as `bet-creation.http` and `bet-update.http`:

- Happy path: `GET Bankrolls({{bankrollID}})/BetTrackerService.getBankrollStats()` — returns full stats object
- Error case: same call with an unknown UUID — expects 404

### Integration (`test/integration/bankroll-stats.test.ts`)
- Happy path: calls the bound function for a known bankroll, asserts `profit`, `roi`, `winRate`, presence of `byTipster` and `byBookmaker` arrays with correct entries
- 404 case: unknown bankroll ID returns error with expected code and message
- Uses existing seed data from `test/data/`; rows added if needed to cover all result types

### Unit (`test/unit/services/bet-tracker-service/business-rules/bankroll-stats.test.ts`)
- Fixed, hand-crafted bet arrays (no faker) for deterministic P&L assertions
- Covers: each result type individually (WIN, LOSS, HALF_WIN, HALF_LOSS, VOID, CANCELLED)
- Covers: division-by-zero guards (empty bets array, all-VOID/CANCELLED bets)
- Covers: correct grouping by tipster and bookmaker
- Covers: null tipster/bookmaker → `"Unknown"` bucket
