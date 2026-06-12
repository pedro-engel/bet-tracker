import { Tipsters, Bets } from '#cds-models/bettracker';

const TipsterRepository = {
  // Returns count of bets that reference this tipster within the same bankroll
  async getBetCountByTipsterId(tipsterId: string): Promise<number> {
    const tipster = await SELECT.one.from(Tipsters).columns('bankroll_ID').where({ ID: tipsterId });
    if (!tipster) return 0;
    const rows = await SELECT.from(Bets).where({ tipster_ID: tipsterId, bankroll_ID: tipster.bankroll_ID }) || [];
    return rows.length;
  },

  // Deletes a tipster by ID
  async deleteTipster(id: string): Promise<void> {
    await DELETE.from(Tipsters).where({ ID: id });
  },
};

export { TipsterRepository };
