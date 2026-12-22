import { ErrorBetNotFound } from '../common/errors/error-bet-not-found';
import { ErrorInvalidSelectionIds } from '../common/errors/error-invalid-selection-ids';
import { ErrorInvalidSelectionResult } from '../common/errors/error-invalid-selection-result';
import { ErrorPendingSelectionResult } from '../common/errors/error-pending-selection-result';
import { ErrorDuplicateSelectionIds } from '../common/errors/error-duplicate-selection-ids';

type SelectionPayloadItem = { id: string; result: string };
type BetWithSelections = { result: string; selections: Array<{ ID: string }> };

// All settlement-valid result values; PENDING is excluded and validated separately
const VALID_SETTLEMENT_RESULTS = ['WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED'] as const;

const BetSettlementValidation = {
  // Validates all preconditions before settling; throws on first violation
  validate(betId: string, payload: SelectionPayloadItem[], bet: BetWithSelections | null): void {
    this._validateBetExists(bet);
    this._validateNoDuplicateIds(payload);
    this._validateSelectionIds(payload, bet!);
    this._validateResultsAreValid(payload);
    this._validateNoSelectionIsPending(payload);
  },

  // Throws if no bet was found for the given ID
  _validateBetExists(bet: BetWithSelections | null): void {
    if (!bet) throw new ErrorBetNotFound();
  },

  // Throws if the payload carries the same selection ID more than once
  // (a Set-based comparison would otherwise mask duplicates with conflicting results)
  _validateNoDuplicateIds(payload: SelectionPayloadItem[]): void {
    const ids = payload.map(s => s.id);
    if (new Set(ids).size !== ids.length) throw new ErrorDuplicateSelectionIds();
  },

  // Throws if payload IDs don't exactly match the bet's selection IDs
  _validateSelectionIds(payload: SelectionPayloadItem[], bet: BetWithSelections): void {
    const betIds     = new Set(bet.selections.map(s => s.ID));
    const payloadIds = new Set(payload.map(s => s.id));
    const match = betIds.size === payloadIds.size && [...betIds].every(id => payloadIds.has(id));
    if (!match) throw new ErrorInvalidSelectionIds();
  },

  // Throws if any result is not a recognised settlement value; PENDING is routed to its own check
  _validateResultsAreValid(payload: SelectionPayloadItem[]): void {
    const validSet = new Set<string>(VALID_SETTLEMENT_RESULTS);
    if (payload.some(s => s.result !== 'PENDING' && !validSet.has(s.result))) {
      throw new ErrorInvalidSelectionResult();
    }
  },

  // Throws if any selection in the payload carries result PENDING
  _validateNoSelectionIsPending(payload: SelectionPayloadItem[]): void {
    if (payload.some(s => s.result === 'PENDING')) throw new ErrorPendingSelectionResult();
  },
};

export default BetSettlementValidation;

