import { describe, it, expect, beforeEach } from '@jest/globals';
import cds from '@sap/cds';

const BANKROLLS = '/odata/v4/bet-tracker/Bankrolls';
const USER_ID = '55555555-0000-0000-0000-000000000001';

describe('Bankroll creation — currentCapital initialisation', () => {
  const srv = cds.test(__dirname + '/../..', '--in-memory');

  beforeEach(async () => {
    await srv.data.reset();
  });

  it('starts currentCapital at initialCapital when not provided', async () => {
    const { status, data } = await srv.POST(BANKROLLS, {
      name: 'New Bankroll',
      currency: 'BRL',
      user_ID: USER_ID,
      initialCapital: 500,
    });

    expect(status).toBe(201);
    expect(Number(data.currentCapital)).toBeCloseTo(500, 2);
  });

  it('defaults both capitals to 0 when initialCapital is omitted', async () => {
    const { status, data } = await srv.POST(BANKROLLS, {
      name: 'Empty Bankroll',
      currency: 'BRL',
      user_ID: USER_ID,
    });

    expect(status).toBe(201);
    expect(Number(data.currentCapital)).toBeCloseTo(0, 2);
  });

  it('respects an explicitly provided currentCapital', async () => {
    const { status, data } = await srv.POST(BANKROLLS, {
      name: 'Partial Bankroll',
      currency: 'BRL',
      user_ID: USER_ID,
      initialCapital: 500,
      currentCapital: 480,
    });

    expect(status).toBe(201);
    expect(Number(data.currentCapital)).toBeCloseTo(480, 2);
  });
});
