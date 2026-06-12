import { Tipsters, Bets } from '#cds-models/bettracker';

const TipsterRepository = {
  // Returns count of bets that reference this tipster
  async getBetCountByTipsterId(tipsterId: string): Promise<number> {
    const rows = await SELECT.from(Bets).where({ tipster_ID: tipsterId }) || [];
    return rows.length;
  },

  // Deletes a tipster by ID
  async deleteTipster(id: string): Promise<void> {
    await DELETE.from(Tipsters).where({ ID: id });
  },
};

export { TipsterRepository };
