import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';
import GetBankrollStatsHandler from './services/bet-tracker-service/handler/on/get-bankroll-stats.handler';
import GetDashboardStatsHandler from './services/bet-tracker-service/handler/on/get-dashboard-stats.handler';
import ValidateDeleteCompetitionHandler from './services/bet-tracker-service/handler/before/validate-delete-competition.handler';
import ValidateDeleteTipsterHandler from './services/bet-tracker-service/handler/before/validate-delete-tipster.handler';
import ValidateDeleteBookmakerHandler from './services/bet-tracker-service/handler/before/validate-delete-bookmaker.handler';
import ValidateDeleteTeamHandler from './services/bet-tracker-service/handler/before/validate-delete-team.handler';
import InitBankrollCapitalHandler from './services/bet-tracker-service/handler/before/init-bankroll-capital.handler';

module.exports = (srv: Service) => {
  // Builds an auth context from the request user for ownership enforcement
  const authOf = (req: any) => ({
    userId: req.user?.attr?.userId ?? null,
    isAdmin: req.user?.is?.('admin') ?? false,
  });

  srv.on('createBet', async (req: any) => {
    try {
      return await OnCreateBetHandler.create(req.data, authOf(req));
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('updateBetResult', async (req: any) => {
    try {
      return await OnUpdateBetResultHandler.settle(req.data.betId, req.data.selections, authOf(req));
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

  srv.on('getDashboardStats', 'Bankrolls', async (req: any) => {
    try {
      const bankrollID: string = req.params[0].ID;
      const { dateFrom, dateTo, tipsterFilter, bookmakerFilter, championshipFilter } = req.data;
      // dateFrom/dateTo filter only when a non-empty value is supplied;
      // the dimension filters apply only when a non-empty value is supplied.
      const filters = {
        dateFrom: dateFrom ? dateFrom : null,
        dateTo: dateTo ? dateTo : null,
        tipsterFilter: tipsterFilter ? tipsterFilter : undefined,
        bookmakerFilter: bookmakerFilter ? bookmakerFilter : undefined,
        championshipFilter: championshipFilter ? championshipFilter : undefined,
      };
      return await GetDashboardStatsHandler.get(bankrollID, filters);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Initialise a new bankroll's running balance from its initialCapital
  srv.before('CREATE', 'Bankrolls', async (req: any) => {
    try {
      InitBankrollCapitalHandler.init(req.data);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of competitions that have linked bets
  srv.before('DELETE', 'Competitions', async (req: any) => {
    try {
      await ValidateDeleteCompetitionHandler.validate(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of tipsters that have linked bets
  srv.before('DELETE', 'Tipsters', async (req: any) => {
    try {
      await ValidateDeleteTipsterHandler.validate(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of bookmakers that have linked bets
  srv.before('DELETE', 'Bookmakers', async (req: any) => {
    try {
      await ValidateDeleteBookmakerHandler.validate(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  // Guard: block deletion of teams that are used in matches
  srv.before('DELETE', 'Teams', async (req: any) => {
    try {
      await ValidateDeleteTeamHandler.validate(req.params[0].ID);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });
};
