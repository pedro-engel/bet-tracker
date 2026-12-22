import { describe, expect, it, jest, beforeEach } from '@jest/globals';

// Mocks must be declared before the module under test is imported
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/ownership-authorization');
jest.mock('../../../../../srv/services/bet-tracker-service/repositories/bet.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/repositories/selection.repository');

import OnUpdateBetResultHandler from '../../../../../srv/services/bet-tracker-service/handler/on/update-bet-result.handler';
import BetSettlementValidation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-settlement-validation';
import BetResultComputation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation';
import OwnershipAuthorization from '../../../../../srv/services/bet-tracker-service/business-rules/ownership-authorization';
import { BetRepository } from '../../../../../srv/services/bet-tracker-service/repositories/bet.repository';
import { SelectionRepository } from '../../../../../srv/services/bet-tracker-service/repositories/selection.repository';

const MockedValidation   = BetSettlementValidation as jest.Mocked<typeof BetSettlementValidation>;
const MockedComputation  = BetResultComputation    as jest.Mocked<typeof BetResultComputation>;
const MockedOwnership    = OwnershipAuthorization  as jest.Mocked<typeof OwnershipAuthorization>;
const MockedBetRepo      = BetRepository           as jest.Mocked<typeof BetRepository>;
const MockedSelectionRepo = SelectionRepository    as jest.Mocked<typeof SelectionRepository>;

const BET_ID = 'bet-abc';
// Admin context bypasses ownership; these tests focus on settle orchestration
const ADMIN_AUTH = { userId: 'admin-1', isAdmin: true };

const PENDING_BET = {
  ID: BET_ID,
  betType: 'SINGLE',
  result: 'PENDING',
  selections: [{ ID: 'sel-1' }],
};

const SETTLED_BET = {
  ID: BET_ID,
  betType: 'SINGLE',
  result: 'WIN',
  selections: [{ ID: 'sel-1' }],
};

const SELECTIONS = [{ id: 'sel-1', result: 'WIN' }];

describe('OnUpdateBetResultHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default happy-path stubs
    MockedBetRepo.getBetWithSelections.mockResolvedValue(PENDING_BET as any);
    MockedValidation.validate.mockReturnValue(undefined);
    MockedComputation.compute.mockReturnValue('WIN');
    MockedSelectionRepo.updateSelectionResults.mockResolvedValue(undefined as any);
    MockedBetRepo.settleBet.mockResolvedValue(undefined);
    MockedBetRepo.getBetById.mockResolvedValue(SETTLED_BET as any);
    MockedOwnership.assertBetOwner.mockResolvedValue(undefined);
  });

  describe('settle — happy path', () => {
    it('calls getBetWithSelections with the given betId first', async () => {
      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedBetRepo.getBetWithSelections).toHaveBeenCalledTimes(1);
      expect(MockedBetRepo.getBetWithSelections).toHaveBeenCalledWith(BET_ID);
    });

    it('calls validate with betId, selections, and the fetched bet', async () => {
      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedValidation.validate).toHaveBeenCalledTimes(1);
      expect(MockedValidation.validate).toHaveBeenCalledWith(BET_ID, SELECTIONS, PENDING_BET);
    });

    it('calls compute with the bet type and selections', async () => {
      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedComputation.compute).toHaveBeenCalledTimes(1);
      expect(MockedComputation.compute).toHaveBeenCalledWith(PENDING_BET.betType, SELECTIONS);
    });

    it('calls updateSelectionResults with the payload', async () => {
      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedSelectionRepo.updateSelectionResults).toHaveBeenCalledTimes(1);
      expect(MockedSelectionRepo.updateSelectionResults).toHaveBeenCalledWith(SELECTIONS);
    });

    it('calls settleBet with betId and the computed result', async () => {
      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedBetRepo.settleBet).toHaveBeenCalledTimes(1);
      // First two args must match; third arg is a timestamp so only check arity
      const [id, result] = (MockedBetRepo.settleBet as jest.Mock).mock.calls[0];
      expect(id).toBe(BET_ID);
      expect(result).toBe('WIN');
    });

    it('returns the settled bet from the final getBetById call', async () => {
      // Act
      const result = await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(MockedBetRepo.getBetById).toHaveBeenCalledTimes(1);
      expect(MockedBetRepo.getBetById).toHaveBeenCalledWith(BET_ID);
      expect(result).toEqual(SETTLED_BET);
    });

    it('calls methods in the correct order', async () => {
      // Arrange — track call order via a shared log
      const callOrder: string[] = [];
      MockedBetRepo.getBetWithSelections.mockImplementation(async () => { callOrder.push('getBetWithSelections'); return PENDING_BET as any; });
      MockedValidation.validate.mockImplementation(() => { callOrder.push('validate'); return undefined; });
      MockedComputation.compute.mockImplementation(() => { callOrder.push('compute'); return 'WIN'; });
      MockedSelectionRepo.updateSelectionResults.mockImplementation(async () => { callOrder.push('updateSelectionResults'); return undefined as any; });
      MockedBetRepo.settleBet.mockImplementation(async () => { callOrder.push('settleBet'); });
      MockedBetRepo.getBetById.mockImplementation(async () => { callOrder.push('getBetById'); return SETTLED_BET as any; });

      // Act
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH);

      // Assert
      expect(callOrder).toEqual([
        'getBetWithSelections',
        'validate',
        'compute',
        'updateSelectionResults',
        'settleBet',
        'getBetById',
      ]);
    });
  });

  describe('settle — validation failure', () => {
    it('does not call updateSelectionResults when validate throws', async () => {
      // Arrange
      MockedValidation.validate.mockImplementation(() => { throw new Error('bet not found'); });

      // Act & Assert
      await expect(OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH)).rejects.toThrow('bet not found');
      expect(MockedSelectionRepo.updateSelectionResults).not.toHaveBeenCalled();
    });

    it('does not call settleBet when validate throws', async () => {
      // Arrange
      MockedValidation.validate.mockImplementation(() => { throw new Error('already settled'); });

      // Act & Assert
      await expect(OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH)).rejects.toThrow('already settled');
      expect(MockedBetRepo.settleBet).not.toHaveBeenCalled();
    });

    it('does not call getBetById when validate throws', async () => {
      // Arrange
      MockedValidation.validate.mockImplementation(() => { throw new Error('invalid selections'); });

      // Act & Assert
      await expect(OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH)).rejects.toThrow();
      expect(MockedBetRepo.getBetById).not.toHaveBeenCalled();
    });

    it('propagates the error thrown by getBetWithSelections', async () => {
      // Arrange
      MockedBetRepo.getBetWithSelections.mockRejectedValue(new Error('db error'));

      // Act & Assert
      await expect(OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, ADMIN_AUTH)).rejects.toThrow('db error');
      expect(MockedValidation.validate).not.toHaveBeenCalled();
    });
  });

  describe('settle — ownership', () => {
    const OWNER_AUTH = { userId: 'owner-1', isAdmin: false };

    it('checks bet ownership before fetching the bet', async () => {
      await OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, OWNER_AUTH);
      expect(MockedOwnership.assertBetOwner).toHaveBeenCalledWith(BET_ID, 'owner-1', false);
    });

    it('does not settle when the ownership check fails', async () => {
      MockedOwnership.assertBetOwner.mockRejectedValue(new Error('Forbidden'));

      await expect(OnUpdateBetResultHandler.settle(BET_ID, SELECTIONS, OWNER_AUTH)).rejects.toThrow('Forbidden');
      expect(MockedBetRepo.getBetWithSelections).not.toHaveBeenCalled();
      expect(MockedBetRepo.settleBet).not.toHaveBeenCalled();
    });
  });
});
