import { ErrorBetAlreadySettled } from '../common/errors/error-bet-already-settled';
import { ErrorBetNotFound } from '../common/errors/error-bet-not-found';
import { ErrorInvalidSelectionIds } from '../common/errors/error-invalid-selection-ids';
import { ErrorPendingSelectionResult } from '../common/errors/error-pending-selection-result';

type SelectionPayloadItem = { id: string; result: string };
type BetWithSelections = { result: string; selections: Array<{ ID: string }> };

const BetSettlementValidation = {
  // Validates all preconditions before settling; throws on first violation
  validate(betId: string, payload: SelectionPayloadItem[], bet: BetWithSelections | null): void {
    this._validateBetExists(bet);
    this._validateNotAlreadySettled(bet!);
    this._validateSelectionIds(payload, bet!);
    this._validateNoSelectionIsPending(payload);
  },

  // Throws if no bet was found for the given ID
  _validateBetExists(bet: BetWithSelections | null): void {
    if (!bet) throw new ErrorBetNotFound();
  },

  // Throws if the bet result is not PENDING (already settled)
  _validateNotAlreadySettled(bet: BetWithSelections): void {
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
