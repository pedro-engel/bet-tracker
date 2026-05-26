import { describe, expect, it, jest, beforeEach } from '@jest/globals';

// Mock BetCreation before importing the handler
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bet-creation');

import OnCreateBetHandler from '../../../../../srv/services/bet-tracker-service/handler/on/create-bet.handler';
import BetCreation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-creation';

const MockedBetCreation = BetCreation as jest.Mocked<typeof BetCreation>;

const VALID_DATA = {
  userID: 'user-1',
  bankrollID: 'bankroll-1',
  tipsterID: 'tipster-1',
  bookmakerID: 'bookmaker-1',
  betType: 'SINGLE',
  betDirection: 'BACK',
  stake: 10,
  placedAt: '2026-01-01T00:00:00.000Z',
  selections: [{ sport: 'football', marketType: '1X2', pick: '1', odds: 1.8 }],
};

const CREATED_BET = { ID: 'bet-123', result: 'PENDING', stake: 10, totalOdds: 1.8 };

describe('OnCreateBetHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('delegates to BetCreation.create with the given data', async () => {
      // Arrange
      MockedBetCreation.create.mockResolvedValue(CREATED_BET);

      // Act
      await OnCreateBetHandler.create(VALID_DATA);

      // Assert
      expect(MockedBetCreation.create).toHaveBeenCalledTimes(1);
      expect(MockedBetCreation.create).toHaveBeenCalledWith(VALID_DATA);
    });

    it('returns the result from BetCreation.create', async () => {
      // Arrange
      MockedBetCreation.create.mockResolvedValue(CREATED_BET);

      // Act
      const result = await OnCreateBetHandler.create(VALID_DATA);

      // Assert
      expect(result).toEqual(CREATED_BET);
    });

    it('propagates errors thrown by BetCreation.create', async () => {
      // Arrange
      const error = new Error('Validation failed');
      MockedBetCreation.create.mockRejectedValue(error);

      // Act & Assert
      await expect(OnCreateBetHandler.create(VALID_DATA)).rejects.toThrow('Validation failed');
    });

    it('passes data through unchanged — does not transform or augment it', async () => {
      // Arrange
      MockedBetCreation.create.mockResolvedValue(CREATED_BET);
      const customData = { ...VALID_DATA, notes: 'test note' };

      // Act
      await OnCreateBetHandler.create(customData);

      // Assert: exactly customData, nothing stripped or added
      expect(MockedBetCreation.create).toHaveBeenCalledWith(customData);
    });
  });
});
