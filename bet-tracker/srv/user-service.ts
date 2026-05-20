import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';
import GetBankrollStatsHandler from './services/bet-tracker-service/handler/on/get-bankroll-stats.handler';

module.exports = (srv: Service) => {
  srv.on('createBet', async (req: any) => {
    try {
      return await OnCreateBetHandler.create(req.data);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('updateBetResult', async (req: any) => {
    try {
      return await OnUpdateBetResultHandler.settle(req.data.betId, req.data.selections);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('getBankrollStats', 'Bankrolls', async (req: any) => {
    try {
      const bankrollID: string = req.params[0].ID;
      return await GetBankrollStatsHandler.get(bankrollID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });
};
