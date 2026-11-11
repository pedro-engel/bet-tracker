import { describe, expect, it, jest, beforeEach } from '@jest/globals';

// Mocks declared before the handler import
jest.mock('../../../../../srv/services/bet-tracker-service/repositories/bankroll.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats');

import GetBankrollStatsHandler from '../../../../../srv/services/bet-tracker-service/handler/on/get-bankroll-stats.handler';
import { BankrollRepository } from '../../../../../srv/services/bet-tracker-service/repositories/bankroll.repository';
import BankrollStatsRule from '../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats';
import { ErrorBankrollNotFound } from '../../../../../srv/services/bet-tracker-service/common/errors/error-bankroll-not-found';

const MockedBankrollRepo = BankrollRepository as jest.Mocked<typeof BankrollRepository>;
const MockedStatsRule    = BankrollStatsRule  as jest.Mocked<typeof BankrollStatsRule>;

const BANKROLL_ID = 'bankroll-xyz';

const BANKROLL = { ID: BANKROLL_ID, name: 'Main Bankroll', currency: 'EUR' };

const BETS_WITH_LOOKUPS = [
  { ID: 'bet-1', stake: 10, totalOdds: 2.0, result: 'WIN',  tipster_ID: 'tip-1', bookmaker_ID: 'book-1' },
  { ID: 'bet-2', stake: 5,  totalOdds: 1.5, result: 'LOSS', tipster_ID: 'tip-2', bookmaker_ID: 'book-1' },
  { ID: 'bet-3', stake: 8,  totalOdds: 3.0, result: 'WIN',  tipster_ID: null,    bookmaker_ID: null },
];

const TIPSTERS   = { 'tip-1': 'Tipster A', 'tip-2': 'Tipster B' };
const BOOKMAKERS = { 'book-1': 'Bookmaker X' };

const STATS_RESULT = { bankrollID: BANKROLL_ID, totalBets: 3, wins: 2 };

describe('GetBankrollStatsHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default happy-path stubs
    MockedBankrollRepo.getBankrollById.mockResolvedValue(BANKROLL as any);
    MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue(BETS_WITH_LOOKUPS as any);
    MockedBankrollRepo.getTipstersByIds.mockResolvedValue(TIPSTERS);
    MockedBankrollRepo.getBookmakersByIds.mockResolvedValue(BOOKMAKERS);
    MockedStatsRule.compute.mockReturnValue(STATS_RESULT as any);
  });

  describe('get — 404 branch', () => {
    it('throws ErrorBankrollNotFound when bankroll does not exist', async () => {
      // Arrange
      MockedBankrollRepo.getBankrollById.mockResolvedValue(null);

      // Act & Assert
      await expect(GetBankrollStatsHandler.get(BANKROLL_ID)).rejects.toThrow(ErrorBankrollNotFound);
    });

    it('does not call getBetsByBankrollId when bankroll is null', async () => {
      // Arrange
      MockedBankrollRepo.getBankrollById.mockResolvedValue(null);

      // Act
      await expect(GetBankrollStatsHandler.get(BANKROLL_ID)).rejects.toThrow();

      // Assert
      expect(MockedBankrollRepo.getBetsByBankrollId).not.toHaveBeenCalled();
    });

    it('does not call getTipstersByIds when bankroll is null', async () => {
      // Arrange
      MockedBankrollRepo.getBankrollById.mockResolvedValue(null);

      // Act
      await expect(GetBankrollStatsHandler.get(BANKROLL_ID)).rejects.toThrow();

      // Assert
      expect(MockedBankrollRepo.getTipstersByIds).not.toHaveBeenCalled();
    });

    it('does not call getBookmakersByIds when bankroll is null', async () => {
      // Arrange
      MockedBankrollRepo.getBankrollById.mockResolvedValue(null);

      // Act
      await expect(GetBankrollStatsHandler.get(BANKROLL_ID)).rejects.toThrow();

      // Assert
      expect(MockedBankrollRepo.getBookmakersByIds).not.toHaveBeenCalled();
    });

    it('does not call BankrollStatsRule.compute when bankroll is null', async () => {
      // Arrange
      MockedBankrollRepo.getBankrollById.mockResolvedValue(null);

      // Act
      await expect(GetBankrollStatsHandler.get(BANKROLL_ID)).rejects.toThrow();

      // Assert
      expect(MockedStatsRule.compute).not.toHaveBeenCalled();
    });
  });

  describe('get — happy path', () => {
    it('calls getBankrollById with the given bankrollID', async () => {
      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      expect(MockedBankrollRepo.getBankrollById).toHaveBeenCalledTimes(1);
      expect(MockedBankrollRepo.getBankrollById).toHaveBeenCalledWith(BANKROLL_ID);
    });

    it('calls getBetsByBankrollId with the given bankrollID', async () => {
      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      expect(MockedBankrollRepo.getBetsByBankrollId).toHaveBeenCalledTimes(1);
      expect(MockedBankrollRepo.getBetsByBankrollId).toHaveBeenCalledWith(BANKROLL_ID);
    });

    it('passes only unique non-null tipster IDs from bets to getTipstersByIds', async () => {
      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert: tip-1 and tip-2 are present; null is excluded; no duplicates
      const [ids] = (MockedBankrollRepo.getTipstersByIds as jest.Mock).mock.calls[0];
      expect(ids).toHaveLength(2);
      expect(ids).toContain('tip-1');
      expect(ids).toContain('tip-2');
      expect(ids).not.toContain(null);
    });

    it('passes only unique non-null bookmaker IDs from bets to getBookmakersByIds', async () => {
      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert: book-1 appears twice but should be deduplicated; null excluded
      const [ids] = (MockedBankrollRepo.getBookmakersByIds as jest.Mock).mock.calls[0];
      expect(ids).toHaveLength(1);
      expect(ids).toContain('book-1');
      expect(ids).not.toContain(null);
    });

    it('passes an empty array to getTipstersByIds when no bets have a tipster_ID', async () => {
      // Arrange — bets with no tipster
      const betsNoTipster = [
        { ID: 'bet-1', stake: 10, totalOdds: 2.0, result: 'WIN', tipster_ID: null, bookmaker_ID: 'book-1' },
      ];
      MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue(betsNoTipster as any);

      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      const [ids] = (MockedBankrollRepo.getTipstersByIds as jest.Mock).mock.calls[0];
      expect(ids).toEqual([]);
    });

    it('passes an empty array to getBookmakersByIds when no bets have a bookmaker_ID', async () => {
      // Arrange — bets with no bookmaker
      const betsNoBookmaker = [
        { ID: 'bet-1', stake: 10, totalOdds: 2.0, result: 'WIN', tipster_ID: 'tip-1', bookmaker_ID: null },
      ];
      MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue(betsNoBookmaker as any);

      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      const [ids] = (MockedBankrollRepo.getBookmakersByIds as jest.Mock).mock.calls[0];
      expect(ids).toEqual([]);
    });

    it('calls BankrollStatsRule.compute with bankroll, bets, tipsters, and bookmakers', async () => {
      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      expect(MockedStatsRule.compute).toHaveBeenCalledTimes(1);
      expect(MockedStatsRule.compute).toHaveBeenCalledWith(BANKROLL, BETS_WITH_LOOKUPS, TIPSTERS, BOOKMAKERS);
    });

    it('returns the result from BankrollStatsRule.compute', async () => {
      // Act
      const result = await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      expect(result).toEqual(STATS_RESULT);
    });
  });

  describe('get — empty bankroll', () => {
    it('calls getTipstersByIds with an empty array when there are no bets', async () => {
      // Arrange
      MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue([]);

      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      const [ids] = (MockedBankrollRepo.getTipstersByIds as jest.Mock).mock.calls[0];
      expect(ids).toEqual([]);
    });

    it('calls getBookmakersByIds with an empty array when there are no bets', async () => {
      // Arrange
      MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue([]);

      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      const [ids] = (MockedBankrollRepo.getBookmakersByIds as jest.Mock).mock.calls[0];
      expect(ids).toEqual([]);
    });

    it('still calls BankrollStatsRule.compute with empty bets array', async () => {
      // Arrange
      MockedBankrollRepo.getBetsByBankrollId.mockResolvedValue([]);
      MockedBankrollRepo.getTipstersByIds.mockResolvedValue({});
      MockedBankrollRepo.getBookmakersByIds.mockResolvedValue({});

      // Act
      await GetBankrollStatsHandler.get(BANKROLL_ID);

      // Assert
      expect(MockedStatsRule.compute).toHaveBeenCalledWith(BANKROLL, [], {}, {});
    });
  });
});
