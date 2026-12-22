import { Bets, BetResult } from '#cds-models/bettracker';
import { readField, normalizeRow } from '../common/read-field';

const BetRepository = {
  // Inserts a new bet and returns its generated ID
  async createBet(data: Record<string, unknown>): Promise<string> {
    const [row] = await INSERT.into(Bets).entries(data);
    return readField<string>(row, 'ID') as string;
  },

  // Fetches a single bet by ID
  async getBetById(id: string): Promise<unknown> {
    return SELECT.one.from(Bets).where({ ID: id });
  },

  // Fetches a bet with its selections in a single query; returns null if not found.
  // Keys are normalised to CSN casing so downstream reads (betType, selections[].ID)
  // work on both SQLite and PostgreSQL.
  async getBetWithSelections(id: string): Promise<unknown> {
    // as any required: typed .columns() overload does not accept the expand form needed here
    const bet = await (SELECT.one.from(Bets)
      .where({ ID: id }) as any)
      .columns('*', { ref: ['selections'], expand: ['*'] }) || null;
    return normalizeRow(bet, ['ID', 'betType', 'result', 'bankroll_ID', 'user_ID'], {
      selections: ['ID', 'result'],
    });
  },

  // Updates a bet's result and settledAt timestamp
  async settleBet(id: string, result: string, settledAt: string): Promise<void> {
    // narrowing cast is safe: result is validated by BetSettlementValidation before reaching here
    await UPDATE(Bets).set({ result: result as BetResult, settledAt }).where({ ID: id });
  },

  // Fetches the minimal financial fields needed for capital delta calculation.
  // Reads are case-insensitive so this works on SQLite (camelCase) and
  // PostgreSQL (lower case) alike.
  async getBetFinancials(id: string): Promise<{ result: string; stake: number; potentialReturn: number; bankroll_ID: string } | null> {
    const row = await SELECT.one.from(Bets)
      .columns('result', 'stake', 'potentialReturn', 'bankroll_ID')
      .where({ ID: id });
    if (!row) return null;
    return {
      result: readField<string>(row, 'result') as string,
      stake: Number(readField(row, 'stake')),
      potentialReturn: Number(readField(row, 'potentialReturn')),
      bankroll_ID: readField<string>(row, 'bankroll_ID') as string,
    };
  },

  // Returns the owner (user_ID) of a bet, or null if it does not exist
  async getBetOwner(id: string): Promise<string | null> {
    const row = await SELECT.one.from(Bets).columns('user_ID').where({ ID: id });
    return readField<string>(row, 'user_ID') ?? null;
  },
};

export { BetRepository };

