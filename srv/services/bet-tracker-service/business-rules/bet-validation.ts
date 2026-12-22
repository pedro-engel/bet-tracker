import { ErrorInvalidStake } from '../common/errors/error-invalid-stake';
import { ErrorNoSelections } from '../common/errors/error-no-selections';
import { ErrorInvalidOdds } from '../common/errors/error-invalid-odds';
import { ErrorInvalidSelectionCount } from '../common/errors/error-invalid-selection-count';
import { BET_RESPONSE_MESSAGES } from '../common/response-messages';

// Hard cap on selections per bet, protecting against oversized payloads
const MAX_SELECTIONS = 50;

type SelectionLike = { odds?: unknown };

const BetValidation = {
  validateStake(stake: number): void {
    // Reject non-positive, non-finite (NaN/Infinity) and missing values
    if (!Number.isFinite(stake) || stake <= 0) throw new ErrorInvalidStake();
  },

  validateSelections(selections: unknown[]): void {
    if (!selections?.length) throw new ErrorNoSelections();
    if (selections.length > MAX_SELECTIONS) {
      throw new ErrorInvalidSelectionCount(BET_RESPONSE_MESSAGES.TOO_MANY_SELECTIONS);
    }
  },

  // Each selection's odds must be a finite number >= 1 (odds below 1 are impossible)
  validateOdds(selections: SelectionLike[]): void {
    for (const s of selections) {
      const odds = Number(s.odds);
      if (!Number.isFinite(odds) || odds < 1) throw new ErrorInvalidOdds();
    }
  },

  // Enforces the selection count implied by the bet type
  validateSelectionCountForType(betType: string, count: number): void {
    if (betType === 'SINGLE' && count !== 1) {
      throw new ErrorInvalidSelectionCount(BET_RESPONSE_MESSAGES.SINGLE_REQUIRES_ONE_SELECTION);
    }
    if (betType === 'MULTIPLE' && count < 2) {
      throw new ErrorInvalidSelectionCount(BET_RESPONSE_MESSAGES.MULTIPLE_REQUIRES_TWO_SELECTIONS);
    }
  },
};
export default BetValidation;
