import { describe, expect, it, jest, beforeEach } from '@jest/globals';

// Mock dependencies before importing the handler
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-creation');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/ownership-authorization');

import OnCreateBetHandler from '../../../../../srv/services/bet-tracker-service/handler/on/create-bet.handler';
import BetCreation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-creation';
import OwnershipAuthorization from '../../../../../srv/services/bet-tracker-service/business-rules/ownership-authorization';

const MockedBetCreation = BetCreation as jest.Mocked<typeof BetCreation>;
const MockedOwnership = OwnershipAuthorization as jest.Mocked<typeof OwnershipAuthorization>;

const VALID_DATA = {
  userID: 'user-1',
  bankrollID: 'bankroll-1',
  tipsterID: 'tipster-1',
  bookmakerID: 'bookmaker-1',
  betType: 'SINGLE',
  stake: 10,
  placedAt: '2026-01-01T00:00:00.000Z',
  selections: [{ sportID: 'sport-1', marketTypeID: 'mt-1', pick: '1', odds: 1.8 }],
};

const CREATED_BET = { ID: 'bet-123', result: 'PENDING', stake: 10, totalOdds: 1.8 };

const OWNER_AUTH = { userId: 'owner-1', isAdmin: false };
const ADMIN_AUTH = { userId: 'admin-1', isAdmin: true };

describe('OnCreateBetHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MockedOwnership.assertBankrollOwner.mockResolvedValue(undefined);
    MockedBetCreation.create.mockResolvedValue(CREATED_BET);
  });

  describe('create', () => {
    it('checks bankroll ownership before creating', async () => {
      await OnCreateBetHandler.create(VALID_DATA, OWNER_AUTH);

      expect(MockedOwnership.assertBankrollOwner).toHaveBeenCalledWith(
        'bankroll-1',
        'owner-1',
        false,
      );
    });

    it('forces the bet owner to the authenticated user (ignores payload userID)', async () => {
      await OnCreateBetHandler.create(VALID_DATA, OWNER_AUTH);

      expect(MockedBetCreation.create).toHaveBeenCalledWith(
        expect.objectContaining({ userID: 'owner-1' }),
      );
    });

    it('lets an admin keep the payload userID', async () => {
      await OnCreateBetHandler.create(VALID_DATA, ADMIN_AUTH);

      expect(MockedBetCreation.create).toHaveBeenCalledWith(
        expect.objectContaining({ userID: 'user-1' }),
      );
    });

    it('does not create the bet when ownership check fails', async () => {
      MockedOwnership.assertBankrollOwner.mockRejectedValue(new Error('Forbidden'));

      await expect(OnCreateBetHandler.create(VALID_DATA, OWNER_AUTH)).rejects.toThrow('Forbidden');
      expect(MockedBetCreation.create).not.toHaveBeenCalled();
    });

    it('returns the result from BetCreation.create', async () => {
      const result = await OnCreateBetHandler.create(VALID_DATA, OWNER_AUTH);
      expect(result).toEqual(CREATED_BET);
    });

    it('propagates errors thrown by BetCreation.create', async () => {
      MockedBetCreation.create.mockRejectedValue(new Error('Validation failed'));
      await expect(OnCreateBetHandler.create(VALID_DATA, OWNER_AUTH)).rejects.toThrow('Validation failed');
    });
  });
});
