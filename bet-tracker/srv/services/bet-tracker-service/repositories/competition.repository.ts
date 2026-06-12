import { Competitions, Matches, Selections } from '#cds-models/bettracker';

const CompetitionRepository = {
  // Returns combined count of matches and selections that reference this competition
  async getUsageCountByCompetitionId(competitionId: string): Promise<number> {
    const matches = await SELECT.from(Matches).where({ competition_ID: competitionId }) || [];
    const selections = await SELECT.from(Selections).where({ competition_ID: competitionId }) || [];
    return matches.length + selections.length;
  },

  // Deletes a competition by ID
  async deleteCompetition(id: string): Promise<void> {
    await DELETE.from(Competitions).where({ ID: id });
  },
};

export { CompetitionRepository };
