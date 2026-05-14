type SelectionInput = {
  matchID?: string;
  competitionID?: string;
  description?: string;
  sport: string;
  marketType: string;
  pick: string;
  odds: number;
};

const SelectionRepository = {
  async createSelections(selections: SelectionInput[], betID: string): Promise<void> {
    await INSERT.into('bettracker.Selections').entries(
      selections.map(s => ({
        bet_ID         : betID,
        match_ID       : s.matchID       ?? null,
        competition_ID : s.competitionID ?? null,
        description    : s.description   ?? null,
        sport          : s.sport,
        marketType     : s.marketType,
        pick           : s.pick,
        odds           : s.odds,
      }))
    );
  },
};
export { SelectionRepository };
