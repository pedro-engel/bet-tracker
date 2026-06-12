import { Teams, Matches } from '#cds-models/bettracker';

const TeamRepository = {
  // Returns count of matches that reference this team as home or away
  async getMatchCountByTeamId(teamId: string): Promise<number> {
    const rows = await SELECT.from(Matches).where({ homeTeam_ID: teamId }).or({ awayTeam_ID: teamId }) || [];
    return rows.length;
  },

  // Deletes a team by ID
  async deleteTeam(id: string): Promise<void> {
    await DELETE.from(Teams).where({ ID: id });
  },
};

export { TeamRepository };
