import { describe, expect, it } from '@jest/globals';
import BankrollCreation from '../../../../../srv/services/bet-tracker-service/business-rules/bankroll-creation';

describe('BankrollCreation.applyInitialCapital', () => {
  it('sets currentCapital to initialCapital when currentCapital is undefined', () => {
    const data: any = { initialCapital: 500 };
    BankrollCreation.applyInitialCapital(data);
    expect(data.currentCapital).toBe(500);
  });

  it('sets currentCapital to initialCapital when currentCapital is null', () => {
    const data: any = { initialCapital: 250, currentCapital: null };
    BankrollCreation.applyInitialCapital(data);
    expect(data.currentCapital).toBe(250);
  });

  it('defaults both to 0 when initialCapital is missing', () => {
    const data: any = {};
    BankrollCreation.applyInitialCapital(data);
    expect(data.currentCapital).toBe(0);
  });

  it('respects an explicitly provided currentCapital', () => {
    const data: any = { initialCapital: 500, currentCapital: 480 };
    BankrollCreation.applyInitialCapital(data);
    expect(data.currentCapital).toBe(480);
  });

  it('coerces string initialCapital to a number', () => {
    const data: any = { initialCapital: '1000.50' };
    BankrollCreation.applyInitialCapital(data);
    expect(data.currentCapital).toBe(1000.5);
  });
});
