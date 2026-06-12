import { Selections } from '#cds-models/bettracker';

const MarketRepository = {
  // Returns count of selections that reference this market
  async getSelectionCountByMarketId(marketId: string): Promise<number> {
    const rows = await SELECT.from(Selections).where({ market_ID: marketId }) || [];
    return rows.length;
  },

  // Deletes a market by ID — uses string name because Markets is not in generated cds-models
  async deleteMarket(id: string): Promise<void> {
    await DELETE.from('bettracker.Markets').where({ ID: id });
  },
};

export { MarketRepository };
