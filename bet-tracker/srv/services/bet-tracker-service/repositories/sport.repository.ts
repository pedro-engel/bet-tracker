import { Selections } from '#cds-models/bettracker';

const SportRepository = {
  // Returns count of selections that reference this sport
  async getSelectionCountBySportId(sportId: string): Promise<number> {
    const rows = await SELECT.from(Selections).where({ sport_ID: sportId }) || [];
    return rows.length;
  },

  // Deletes a sport by ID — uses string name because Sports is not in generated cds-models
  async deleteSport(id: string): Promise<void> {
    await DELETE.from('bettracker.Sports').where({ ID: id });
  },
};

export { SportRepository };
