import { Matches } from '#cds-models/bettracker';

export const TeamRepository = {
  // Counts matches where the team appears as home or away
  async countLinkedMatches(id: string): Promise<number> {
    const rows = await SELECT.from(Matches).columns('ID')
      .where({ homeTeam_ID: id }).or({ awayTeam_ID: id });
    return (rows || []).length;
  },
};
