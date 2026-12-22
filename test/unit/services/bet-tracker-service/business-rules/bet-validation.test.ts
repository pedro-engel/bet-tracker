import { describe, expect, it } from '@jest/globals';
import BetValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-validation';
import { ErrorInvalidStake } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-stake';
import { ErrorNoSelections } from '../../../../../srv/services/bet-tracker-service/common/errors/error-no-selections';
import { ErrorInvalidOdds } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-odds';
import { ErrorInvalidSelectionCount } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-selection-count';
import { BET_RESPONSE_MESSAGES } from '../../../../../srv/services/bet-tracker-service/common/response-messages';

describe('BetValidation', () => {
  describe('validateStake', () => {
    it('accepts positive stake', () => {
      expect(() => BetValidation.validateStake(10)).not.toThrow();
    });

    it('accepts minimum positive stake', () => {
      expect(() => BetValidation.validateStake(0.01)).not.toThrow();
    });

    it('accepts large stake', () => {
      expect(() => BetValidation.validateStake(100000)).not.toThrow();
    });

    it('throws ErrorInvalidStake for stake = 0', () => {
      expect(() => BetValidation.validateStake(0)).toThrow(ErrorInvalidStake);
    });

    it('throws ErrorInvalidStake for negative stake', () => {
      expect(() => BetValidation.validateStake(-1)).toThrow(ErrorInvalidStake);
    });

    it('throws ErrorInvalidStake for NaN', () => {
      expect(() => BetValidation.validateStake(NaN)).toThrow(ErrorInvalidStake);
    });

    it('throws ErrorInvalidStake for Infinity', () => {
      expect(() => BetValidation.validateStake(Infinity)).toThrow(ErrorInvalidStake);
    });

    it('error message matches INVALID_STAKE constant', () => {
      expect(() => BetValidation.validateStake(0)).toThrow(BET_RESPONSE_MESSAGES.INVALID_STAKE);
    });

  });

  describe('validateSelections', () => {
    it('accepts array with one selection', () => {
      expect(() => BetValidation.validateSelections([{ odds: 1.5 }])).not.toThrow();
    });

    it('accepts array with multiple selections', () => {
      expect(() => BetValidation.validateSelections([{}, {}, {}])).not.toThrow();
    });

    it('throws ErrorNoSelections for empty array', () => {
      expect(() => BetValidation.validateSelections([])).toThrow(ErrorNoSelections);
    });

    it('throws ErrorNoSelections for undefined', () => {
      expect(() => BetValidation.validateSelections(undefined as any)).toThrow(ErrorNoSelections);
    });

    it('throws ErrorNoSelections for null', () => {
      expect(() => BetValidation.validateSelections(null as any)).toThrow(ErrorNoSelections);
    });

    it('error message matches NO_SELECTIONS constant', () => {
      expect(() => BetValidation.validateSelections([])).toThrow(BET_RESPONSE_MESSAGES.NO_SELECTIONS);
    });

    it('throws ErrorInvalidSelectionCount when exceeding the 50-selection cap', () => {
      const tooMany = Array.from({ length: 51 }, () => ({ odds: 2 }));
      expect(() => BetValidation.validateSelections(tooMany)).toThrow(ErrorInvalidSelectionCount);
    });

    it('accepts exactly the 50-selection cap', () => {
      const atCap = Array.from({ length: 50 }, () => ({ odds: 2 }));
      expect(() => BetValidation.validateSelections(atCap)).not.toThrow();
    });
  });

  describe('validateOdds', () => {
    it('accepts odds >= 1', () => {
      expect(() => BetValidation.validateOdds([{ odds: 1 }, { odds: 2.5 }])).not.toThrow();
    });

    it('throws ErrorInvalidOdds when odds are below 1', () => {
      expect(() => BetValidation.validateOdds([{ odds: 0.9 }])).toThrow(ErrorInvalidOdds);
    });

    it('throws ErrorInvalidOdds for non-numeric odds', () => {
      expect(() => BetValidation.validateOdds([{ odds: 'abc' }])).toThrow(ErrorInvalidOdds);
    });

    it('throws ErrorInvalidOdds for Infinity', () => {
      expect(() => BetValidation.validateOdds([{ odds: Infinity }])).toThrow(ErrorInvalidOdds);
    });
  });

  describe('validateSelectionCountForType', () => {
    it('accepts SINGLE with exactly one selection', () => {
      expect(() => BetValidation.validateSelectionCountForType('SINGLE', 1)).not.toThrow();
    });

    it('throws for SINGLE with two selections', () => {
      expect(() => BetValidation.validateSelectionCountForType('SINGLE', 2)).toThrow(ErrorInvalidSelectionCount);
    });

    it('accepts MULTIPLE with two or more selections', () => {
      expect(() => BetValidation.validateSelectionCountForType('MULTIPLE', 2)).not.toThrow();
      expect(() => BetValidation.validateSelectionCountForType('MULTIPLE', 5)).not.toThrow();
    });

    it('throws for MULTIPLE with a single selection', () => {
      expect(() => BetValidation.validateSelectionCountForType('MULTIPLE', 1)).toThrow(ErrorInvalidSelectionCount);
    });
  });
});
