import { Selections, Matches } from '#cds-models/bettracker';

export const CompetitionRepository = {
  // Counts distinct bet IDs linked to a competition via direct selection or via a match
  async countLinkedBets(id: string): Promise<number> {
    // Path 1: selection.competition_ID = id (tournament-level bets)
    // TODO: remove as any after regenerating CDS types (Selections type is missing competition_ID)
    const directRows = await SELECT.from(Selections).columns('bet_ID').where({ competition_ID: id } as any) || [];

    // Path 2: selection → match → competition (match-level bets where the match is in this competition)
    const matchRows = await SELECT.from(Matches).columns('ID').where({ competition_ID: id }) || [];
    const matchIds = matchRows.map((r: any) => r.ID);

    let viaMatchRows: any[] = [];
    if (matchIds.length > 0) {
      viaMatchRows = await SELECT.from(Selections).columns('bet_ID').where({ match_ID: { in: matchIds } }) || [];
    }

    // Deduplicate bet IDs across both paths
    const betIds = new Set([...directRows, ...viaMatchRows].map((r: any) => r.bet_ID).filter(Boolean));
    return betIds.size;
  },
};
