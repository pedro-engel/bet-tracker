import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';
import GetBankrollStatsHandler from './services/bet-tracker-service/handler/on/get-bankroll-stats.handler';
import EntityDeleteValidation from './services/bet-tracker-service/business-rules/entity-delete-validation';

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

  // Guard: block deletion of competitions that have linked bets
  srv.before('DELETE', 'Competitions', async (req: any) => {
    try {
      await EntityDeleteValidation.validateCompetitionDelete(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of tipsters that have linked bets
  srv.before('DELETE', 'Tipsters', async (req: any) => {
    try {
      await EntityDeleteValidation.validateTipsterDelete(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of bookmakers that have linked bets
  srv.before('DELETE', 'Bookmakers', async (req: any) => {
    try {
      await EntityDeleteValidation.validateBookmakerDelete(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of teams that are used in matches
  srv.before('DELETE', 'Teams', async (req: any) => {
    try {
      await EntityDeleteValidation.validateTeamDelete(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });
};
