import { describe, expect, it } from '@jest/globals';
import BetValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-validation';
import { ErrorInvalidStake } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-stake';
import { ErrorNoSelections } from '../../../../../srv/services/bet-tracker-service/common/errors/error-no-selections';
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
  });
});
