import { Selections, BetResult } from '#cds-models/bettracker';

type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sportID: string;
  marketTypeID: string;
  pick: string;
  odds: number;
};

type SelectionResultUpdate = { id: string; result: string };

const SelectionRepository = {
  // Inserts multiple selections linked to a bet
  async createSelections(selections: SelectionInput[], betID: string): Promise<void> {
    await INSERT.into(Selections).entries(
      selections.map(s => ({
        bet_ID         : betID,
        match_ID       : s.matchID       ?? null,
        competition_ID : s.competitionID ?? null,
        description    : s.description   ?? null,
        sport_ID       : s.sportID,
        marketType_ID  : s.marketTypeID,
        pick           : s.pick,
        odds           : s.odds,
      }))
    );
  },

  // Updates the result field for each selection in the provided list
  async updateSelectionResults(updates: SelectionResultUpdate[]): Promise<void> {
    for (const { id, result } of updates) {
      // narrowing cast is safe: result is validated by BetSettlementValidation before reaching here
      await UPDATE(Selections).set({ result: result as BetResult }).where({ ID: id });
    }
  },
};

export { SelectionRepository };

