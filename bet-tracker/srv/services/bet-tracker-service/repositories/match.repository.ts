import { Matches, Selections } from '#cds-models/bettracker';

const MatchRepository = {
  // Returns count of selections that reference this match
  async getSelectionCountByMatchId(matchId: string): Promise<number> {
    const rows = await SELECT.from(Selections).where({ match_ID: matchId }) || [];
    return rows.length;
  },

  // Deletes a match by ID
  async deleteMatch(id: string): Promise<void> {
    await DELETE.from(Matches).where({ ID: id });
  },
};

export { MatchRepository };
