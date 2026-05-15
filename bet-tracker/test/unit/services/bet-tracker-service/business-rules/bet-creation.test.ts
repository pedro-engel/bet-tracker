import { describe, expect, it, jest, beforeEach } from '@jest/globals';
import BetCreation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-creation';
import { BetRepository } from '../../../../../srv/services/bet-tracker-service/repositories/bet.repository';
import { SelectionRepository } from '../../../../../srv/services/bet-tracker-service/repositories/selection.repository';
import { ErrorInvalidStake } from '../../../../../srv/services/bet-tracker-service/common/errors/error-invalid-stake';
import { ErrorNoSelections } from '../../../../../srv/services/bet-tracker-service/common/errors/error-no-selections';

jest.mock('../../../../../srv/services/bet-tracker-service/repositories/bet.repository');
jest.mock('../../../../../srv/services/bet-tracker-service/repositories/selection.repository');

const BET_ID = 'bet-id-123';

const BASE_INPUT = {
  userID      : 'user-1',
  bankrollID  : 'bankroll-1',
  tipsterID   : 'tipster-1',
  bookmakerID : 'bookmaker-1',
  betType     : 'SINGLE',
  betDirection: 'BACK',
  stake       : 50,
  placedAt    : '2026-05-14T10:00:00Z',
};

describe('BetCreation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (BetRepository.createBet as jest.Mock).mockResolvedValue(BET_ID);
    (BetRepository.getBetById as jest.Mock).mockResolvedValue({ ID: BET_ID, result: 'PENDING' });
    (SelectionRepository.createSelections as jest.Mock).mockResolvedValue(undefined);
  });

  describe('validation', () => {
    it('throws ErrorNoSelections when selections is empty', async () => {
      await expect(
        BetCreation.create({ ...BASE_INPUT, selections: [] }),
      ).rejects.toThrow(ErrorNoSelections);
    });

    it('throws ErrorInvalidStake when stake is 0', async () => {
      await expect(
        BetCreation.create({ ...BASE_INPUT, stake: 0, selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }] }),
      ).rejects.toThrow(ErrorInvalidStake);
    });

    it('throws ErrorInvalidStake when stake is negative', async () => {
      await expect(
        BetCreation.create({ ...BASE_INPUT, stake: -5, selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }] }),
      ).rejects.toThrow(ErrorInvalidStake);
    });
  });

  describe('odds calculation', () => {
    it('totalOdds equals odds of single selection', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 1.85 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ totalOdds: 1.85 }),
      );
    });

    it('totalOdds is product of all selection odds', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        betType: 'MULTIPLE',
        selections: [
          { sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.00 },
          { sport: 'Football', marketType: 'Match Winner', pick: 'Team B', odds: 2.10 },
          { sport: 'Football', marketType: 'BTTS',        pick: 'Yes',    odds: 1.75 },
        ],
      });

      const expected = 2.00 * 2.10 * 1.75;
      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ totalOdds: expected }),
      );
    });

    it('totalOdds is 1 when all selections have odds of 1', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [
          { sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 1 },
          { sport: 'Football', marketType: 'Match Winner', pick: 'Team B', odds: 1 },
        ],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ totalOdds: 1 }),
      );
    });
  });

  describe('potentialReturn calculation', () => {
    it('potentialReturn = stake × totalOdds', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        stake: 40,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.50 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ potentialReturn: 40 * 2.50 }),
      );
    });

    it('potentialReturn reflects compound odds for multiple bets', async () => {
      const selections = [
        { sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.00 },
        { sport: 'Football', marketType: 'Match Winner', pick: 'Team B', odds: 2.10 },
      ];
      await BetCreation.create({ ...BASE_INPUT, betType: 'MULTIPLE', stake: 20, selections });

      const expectedReturn = 20 * 2.00 * 2.10;
      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ potentialReturn: expectedReturn }),
      );
    });
  });

  describe('repository calls', () => {
    it('creates bet with result PENDING', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ result: 'PENDING' }),
      );
    });

    it('passes correct mapped fields to createBet', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({
          user_ID     : 'user-1',
          bankroll_ID : 'bankroll-1',
          tipster_ID  : 'tipster-1',
          bookmaker_ID: 'bookmaker-1',
        }),
      );
    });

    it('calls createSelections with selections and the new bet ID', async () => {
      const selections = [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }];
      await BetCreation.create({ ...BASE_INPUT, selections });

      expect(SelectionRepository.createSelections).toHaveBeenCalledWith(selections, BET_ID);
    });

    it('calls getBetById with the new bet ID', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(BetRepository.getBetById).toHaveBeenCalledWith(BET_ID);
    });

    it('returns the result of getBetById', async () => {
      const mockBet = { ID: BET_ID, result: 'PENDING', totalOdds: 2.0 };
      (BetRepository.getBetById as jest.Mock).mockResolvedValue(mockBet);

      const result = await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(result).toEqual(mockBet);
    });
  });

  describe('optional fields', () => {
    it('passes notes when provided', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        notes     : 'Test note',
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ notes: 'Test note' }),
      );
    });

    it('passes notes as undefined when not provided', async () => {
      await BetCreation.create({
        ...BASE_INPUT,
        selections: [{ sport: 'Football', marketType: 'Match Winner', pick: 'Team A', odds: 2.0 }],
      });

      expect(BetRepository.createBet).toHaveBeenCalledWith(
        expect.objectContaining({ notes: undefined }),
      );
    });
  });
});
