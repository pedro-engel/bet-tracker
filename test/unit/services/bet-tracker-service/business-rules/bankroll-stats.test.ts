import { describe, it, expect } from '@jest/globals';
import BankrollStatsRule from '../../../../../srv/services/bet-tracker-service/business-rules/bankroll-stats';

const BANKROLL = { ID: 'b1', name: 'Principal', currency: 'BRL' };

// Helper: minimal bet record
function bet(overrides: Record<string, unknown>) {
  return {
    ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN',
    tipster_ID: 't1', bookmaker_ID: 'bk1', ...overrides,
  };
}

const TIPSTERS: Record<string, string>   = { t1: 'Pedro Silva', t2: 'BetGuru' };
const BOOKMAKERS: Record<string, string> = { bk1: 'Bet365', bk2: 'Betway' };

describe('BankrollStatsRule', () => {
  describe('profit per result type', () => {
    it('WIN: profit = stake * (totalOdds - 1)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(100);
      expect(stats.totalStaked).toBe(100);
      expect(stats.totalReturned).toBe(200);
    });

    it('LOSS: profit = -stake, returned = 0', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 50, totalOdds: 1.8, result: 'LOSS' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(-50);
      expect(stats.totalReturned).toBe(0);
    });

    it('HALF_WIN: profit = (stake/2) * (totalOdds - 1)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'HALF_WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(50);
      expect(stats.totalReturned).toBe(150);
    });

    it('HALF_LOSS: profit = -(stake/2)', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'HALF_LOSS' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(-50);
      expect(stats.totalReturned).toBe(50);
    });

    it('VOID: profit = 0, stake counts in totalStaked', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'VOID' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(0);
      expect(stats.totalStaked).toBe(100);
      expect(stats.totalReturned).toBe(100);
    });

    it('CANCELLED: profit = 0, stake counts in totalStaked', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 80, totalOdds: 1.5, result: 'CANCELLED' })], TIPSTERS, BOOKMAKERS);
      expect(stats.profit).toBe(0);
      expect(stats.totalStaked).toBe(80);
      expect(stats.totalReturned).toBe(80);
    });

    it('PENDING bets are excluded from all financial calculations', () => {
      const bets = [
        bet({ stake: 100, totalOdds: 2.0, result: 'WIN' }),
        bet({ ID: '2', stake: 200, totalOdds: 1.5, result: 'PENDING' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.totalStaked).toBe(100);
      expect(stats.pendingBets).toBe(1);
      expect(stats.settledBets).toBe(1);
      expect(stats.totalBets).toBe(2);
    });
  });

  describe('win rate', () => {
    it('is wins / (wins + losses + halfWins + halfLosses)', () => {
      const bets = [
        bet({ ID: '1', result: 'WIN' }),
        bet({ ID: '2', result: 'LOSS' }),
        bet({ ID: '3', result: 'VOID' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.winRate).toBe(0.5);
    });

    it('is 0 when no decisive results', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ result: 'VOID' })], TIPSTERS, BOOKMAKERS);
      expect(stats.winRate).toBe(0);
    });

    it('HALF_WIN counts as decisive but not a win', () => {
      const bets = [
        bet({ ID: '1', result: 'WIN' }),
        bet({ ID: '2', result: 'HALF_WIN' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      // 1 win / (1 WIN + 1 HALF_WIN) = 0.5
      expect(stats.winRate).toBe(0.5);
    });

    it('HALF_LOSS counts as decisive but not a win', () => {
      const bets = [
        bet({ ID: '1', result: 'WIN' }),
        bet({ ID: '2', result: 'HALF_LOSS' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      // 1 win / (1 WIN + 1 HALF_LOSS) = 0.5
      expect(stats.winRate).toBe(0.5);
    });
  });

  describe('ROI', () => {
    it('is profit / totalStaked * 100', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [bet({ stake: 100, totalOdds: 2.0, result: 'WIN' })], TIPSTERS, BOOKMAKERS);
      expect(stats.roi).toBe(100);
    });

    it('is 0 when no bets', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [], TIPSTERS, BOOKMAKERS);
      expect(stats.roi).toBe(0);
    });
  });

  describe('averageOdds', () => {
    it('is mean totalOdds across settled bets', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN' }),
        bet({ ID: '2', stake: 50, totalOdds: 3.0, result: 'LOSS' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.averageOdds).toBe(2.5);
    });

    it('is 0 when no settled bets', () => {
      const stats = BankrollStatsRule.compute(BANKROLL, [], TIPSTERS, BOOKMAKERS);
      expect(stats.averageOdds).toBe(0);
    });
  });

  describe('dimensional grouping', () => {
    it('byTipster groups bets by tipster_ID and sums their metrics', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN', tipster_ID: 't1', bookmaker_ID: 'bk1' }),
        bet({ ID: '2', stake: 50, totalOdds: 1.5, result: 'LOSS', tipster_ID: 't2', bookmaker_ID: 'bk1' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.byTipster).toHaveLength(2);
      const pedro = stats.byTipster.find((t: any) => t.id === 't1');
      expect(pedro.name).toBe('Pedro Silva');
      expect(pedro.wins).toBe(1);
      expect(pedro.profit).toBe(100);
    });

    it('byBookmaker groups bets by bookmaker_ID', () => {
      const bets = [
        bet({ ID: '1', stake: 100, totalOdds: 2.0, result: 'WIN', tipster_ID: 't1', bookmaker_ID: 'bk1' }),
        bet({ ID: '2', stake: 50, totalOdds: 1.5, result: 'LOSS', tipster_ID: 't1', bookmaker_ID: 'bk2' }),
      ];
      const stats = BankrollStatsRule.compute(BANKROLL, bets, TIPSTERS, BOOKMAKERS);
      expect(stats.byBookmaker).toHaveLength(2);
      const bet365 = stats.byBookmaker.find((b: any) => b.id === 'bk1');
      expect(bet365.name).toBe('Bet365');
      expect(bet365.wins).toBe(1);
    });

    it('null tipster_ID groups under id=null, name="Unknown"', () => {
      const stats = BankrollStatsRule.compute(
        BANKROLL,
        [bet({ tipster_ID: null, bookmaker_ID: null, result: 'VOID' })],
        TIPSTERS,
        BOOKMAKERS,
      );
      const unknown = stats.byTipster.find((t: any) => t.id === null);
      expect(unknown).toBeDefined();
      expect(unknown.name).toBe('Unknown');
    });
  });
});
