import { describe, it, expect } from '@jest/globals';
import BetResultComputation from '../../../../../srv/services/bet-tracker-service/business-rules/bet-result-computation';

const sel = (result: string) => ({ result });

describe('BetResultComputation', () => {
  describe('SINGLE bet — direct mapping', () => {
    it.each([
      ['WIN',       'WIN'      ],
      ['LOSS',      'LOSS'     ],
      ['VOID',      'VOID'     ],
      ['HALF_WIN',  'HALF_WIN' ],
      ['HALF_LOSS', 'HALF_LOSS'],
      ['CANCELLED', 'CANCELLED'],
    ])('selection %s → bet %s', (selResult, expected) => {
      expect(BetResultComputation.compute('SINGLE', [sel(selResult)])).toBe(expected);
    });
  });

  describe('MULTIPLE — all CANCELLED → VOID', () => {
    it('all three selections CANCELLED', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('CANCELLED'), sel('CANCELLED'), sel('CANCELLED')])).toBe('VOID');
    });
  });

  describe('MULTIPLE — any LOSS → LOSS (highest priority)', () => {
    it('single LOSS among WINs', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + VOID still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('VOID'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + HALF_WIN still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('HALF_WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + HALF_LOSS still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('HALF_LOSS'), sel('WIN')])).toBe('LOSS');
    });
    it('LOSS + CANCELLED still LOSS', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('LOSS'), sel('CANCELLED'), sel('WIN')])).toBe('LOSS');
    });
  });

  describe('MULTIPLE — any HALF_LOSS (no LOSS) → HALF_LOSS', () => {
    it('HALF_LOSS + WIN + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_LOSS'), sel('WIN'), sel('WIN')])).toBe('HALF_LOSS');
    });
    it('HALF_LOSS + VOID + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_LOSS'), sel('VOID'), sel('WIN')])).toBe('HALF_LOSS');
    });
    it('HALF_WIN + HALF_LOSS → HALF_LOSS beats HALF_WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('HALF_LOSS'), sel('WIN')])).toBe('HALF_LOSS');
    });
  });

  describe('MULTIPLE — any HALF_WIN (no LOSS/HALF_LOSS) → HALF_WIN', () => {
    it('HALF_WIN + WIN + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('WIN'), sel('WIN')])).toBe('HALF_WIN');
    });
    it('HALF_WIN + VOID + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('HALF_WIN'), sel('VOID'), sel('WIN')])).toBe('HALF_WIN');
    });
  });

  describe('MULTIPLE — WIN with VOIDs/CANCELLED → WIN', () => {
    it('all WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('WIN'), sel('WIN')])).toBe('WIN');
    });
    it('WIN + VOID + VOID', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('VOID'), sel('VOID')])).toBe('WIN');
    });
    it('WIN + CANCELLED + WIN', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('WIN'), sel('CANCELLED'), sel('WIN')])).toBe('WIN');
    });
  });

  describe('MULTIPLE — all VOID/CANCELLED (no WIN) → VOID', () => {
    it('all VOID', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('VOID'), sel('VOID'), sel('VOID')])).toBe('VOID');
    });
    it('VOID + CANCELLED', () => {
      expect(BetResultComputation.compute('MULTIPLE', [sel('VOID'), sel('CANCELLED')])).toBe('VOID');
    });
  });

  describe('SYSTEM bet — same priority rules as MULTIPLE', () => {
    it('all WIN → WIN', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('WIN'), sel('WIN'), sel('WIN')])).toBe('WIN');
    });
    it('any LOSS → LOSS', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('LOSS'), sel('WIN'), sel('WIN')])).toBe('LOSS');
    });
    it('any HALF_LOSS (no LOSS) → HALF_LOSS', () => {
      expect(BetResultComputation.compute('SYSTEM', [sel('HALF_LOSS'), sel('WIN'), sel('WIN')])).toBe('HALF_LOSS');
    });
  });
});
