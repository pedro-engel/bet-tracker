import { Selections } from '#cds-models/bettracker';

type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sportID: string;
  marketID: string;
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
        market_ID      : s.marketID,
        pick           : s.pick,
        odds           : s.odds,
      }))
    );
  },

  // Updates the result field for each selection in the provided list
  async updateSelectionResults(updates: SelectionResultUpdate[]): Promise<void> {
    for (const { id, result } of updates) {
      await UPDATE(Selections).set({ result }).where({ ID: id });
    }
  },

  // Deletes all selections belonging to a bet
  async deleteSelectionsForBet(betId: string): Promise<void> {
    await DELETE.from(Selections).where({ bet_ID: betId });
  },
};

export { SelectionRepository };
