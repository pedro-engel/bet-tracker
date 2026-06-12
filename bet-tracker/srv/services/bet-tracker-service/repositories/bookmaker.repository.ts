import { Bookmakers, Bets } from '#cds-models/bettracker';

const BookmakerRepository = {
  // Returns count of bets that reference this bookmaker
  async getBetCountByBookmakerId(bookmakerId: string): Promise<number> {
    const rows = await SELECT.from(Bets).where({ bookmaker_ID: bookmakerId }) || [];
    return rows.length;
  },

  // Deletes a bookmaker by ID
  async deleteBookmaker(id: string): Promise<void> {
    await DELETE.from(Bookmakers).where({ ID: id });
  },
};

export { BookmakerRepository };
