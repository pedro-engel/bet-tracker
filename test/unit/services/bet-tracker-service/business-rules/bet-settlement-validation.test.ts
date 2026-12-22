import { describe, it, expect } from '@jest/globals';
import BetSettlementValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation';
import { ErrorBetNotFound } from '../../../../../srv/services/bet-tracker-service/common/errors/error-bet-not-found';
import { ErrorInvalidSelectionIds } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-selection-ids';
import { ErrorInvalidSelectionResult } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-selection-result';
import { ErrorPendingSelectionResult } from '../../../../../srv/services/bet-tracker-service/common/errors/error-pending-selection-result';
import { ErrorDuplicateSelectionIds } from '../../../../../srv/services/bet-tracker-service/common/errors/error-duplicate-selection-ids';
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

  describe('validate — invalid result value in payload', () => {
    it('throws ErrorInvalidSelectionResult when any selection has an unrecognised result', () => {
      const payload = [{ id: 'sel-1', result: 'Wle' }, { id: 'sel-2', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorInvalidSelectionResult);
    });

    it('throws ErrorInvalidSelectionResult when result is an arbitrary lowercase string', () => {
      const payload = [{ id: 'sel-1', result: 'win' }, { id: 'sel-2', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorInvalidSelectionResult);
    });

    it('passes for each valid settlement result individually', () => {
      for (const result of ['WIN', 'LOSS', 'VOID', 'HALF_WIN', 'HALF_LOSS', 'CANCELLED']) {
        const payload = [{ id: 'sel-1', result }, { id: 'sel-2', result }];
        expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET)).not.toThrow();
      }
    });

    it('error message matches INVALID_SELECTION_RESULT constant', () => {
      const payload = [{ id: 'sel-1', result: 'GARBAGE' }, { id: 'sel-2', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(BET_RESPONSE_MESSAGES.INVALID_SELECTION_RESULT);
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

  describe('validate — SINGLE bet (one-item payload)', () => {
    it('passes validation without throwing for a single selection with result WIN', () => {
      const singleBet = { result: 'PENDING', selections: [{ ID: 'sel-a' }] };
      const singlePayload = [{ id: 'sel-a', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('some-id', singlePayload, singleBet)).not.toThrow();
    });
  });

  describe('validate — duplicate selection IDs in payload', () => {
    it('throws ErrorDuplicateSelectionIds when the same ID appears twice with conflicting results', () => {
      const payload = [{ id: 'sel-1', result: 'WIN' }, { id: 'sel-1', result: 'LOSS' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(ErrorDuplicateSelectionIds);
    });

    it('error message matches DUPLICATE_SELECTION_IDS constant', () => {
      const payload = [{ id: 'sel-1', result: 'WIN' }, { id: 'sel-1', result: 'WIN' }];
      expect(() => BetSettlementValidation.validate('id', payload, PENDING_BET))
        .toThrow(BET_RESPONSE_MESSAGES.DUPLICATE_SELECTION_IDS);
    });
  });
});

