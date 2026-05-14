import BetCreation from '../../business-rules/bet-creation';

const OnCreateBetHandler = {
  async create(data: any): Promise<unknown> {
    return BetCreation.create(data);
  },
};
export default OnCreateBetHandler;
