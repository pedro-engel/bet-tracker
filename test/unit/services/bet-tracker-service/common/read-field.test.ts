import { describe, expect, it } from '@jest/globals';
import { readField, normalizeRow } from '../../../../../srv/services/bet-tracker-service/common/read-field';

describe('readField', () => {
  it('reads the exact-cased key (SQLite style)', () => {
    expect(readField({ user_ID: 'u1' }, 'user_ID')).toBe('u1');
  });

  it('reads the lower-cased key (PostgreSQL style)', () => {
    expect(readField({ user_id: 'u1' }, 'user_ID')).toBe('u1');
    expect(readField({ currentcapital: '10.00' }, 'currentCapital')).toBe('10.00');
  });

  it('returns undefined for a missing field', () => {
    expect(readField({ foo: 1 }, 'user_ID')).toBeUndefined();
  });

  it('returns undefined for a null/undefined row', () => {
    expect(readField(null, 'ID')).toBeUndefined();
    expect(readField(undefined, 'ID')).toBeUndefined();
  });
});

describe('normalizeRow', () => {
  it('rewrites lower-cased keys back to CSN casing', () => {
    const pgRow = { id: 'b1', user_id: 'u1', currentcapital: '10.00', name: 'BR' };
    const out = normalizeRow(pgRow, ['ID', 'user_ID', 'currentCapital', 'name']);
    expect(out.ID).toBe('b1');
    expect(out.user_ID).toBe('u1');
    expect(out.currentCapital).toBe('10.00');
    expect(out.name).toBe('BR');
  });

  it('leaves already-correct SQLite rows unchanged', () => {
    const sqliteRow = { ID: 'b1', user_ID: 'u1', currentCapital: '10.00' };
    const out = normalizeRow(sqliteRow, ['ID', 'user_ID', 'currentCapital']);
    expect(out).toMatchObject(sqliteRow);
  });

  it('normalises nested arrays (expanded selections)', () => {
    const pgBet = {
      id: 'bet1',
      bettype: 'SINGLE',
      selections: [{ id: 'sel1', result: 'WIN' }, { id: 'sel2', result: 'LOSS' }],
    };
    const out = normalizeRow(pgBet, ['ID', 'betType'], { selections: ['ID', 'result'] });
    expect(out.ID).toBe('bet1');
    expect(out.betType).toBe('SINGLE');
    expect(out.selections[0].ID).toBe('sel1');
    expect(out.selections[1].ID).toBe('sel2');
  });

  it('returns the row as-is when null', () => {
    expect(normalizeRow(null, ['ID'])).toBeNull();
  });
});
