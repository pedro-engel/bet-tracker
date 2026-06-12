import { Service } from '@sap/cds';
import { ErrorHandling } from './error-handling/error-handling';
import OnCreateBetHandler from './services/bet-tracker-service/handler/on/create-bet.handler';
import OnUpdateBetResultHandler from './services/bet-tracker-service/handler/on/update-bet-result.handler';
import GetBankrollStatsHandler from './services/bet-tracker-service/handler/on/get-bankroll-stats.handler';
import { BetRepository } from './services/bet-tracker-service/repositories/bet.repository';
import { SelectionRepository } from './services/bet-tracker-service/repositories/selection.repository';
import { TeamRepository } from './services/bet-tracker-service/repositories/team.repository';
import { MatchRepository } from './services/bet-tracker-service/repositories/match.repository';
import { ErrorTeamInUse } from './services/bet-tracker-service/common/errors/error-team-in-use';
import { ErrorMatchInUse } from './services/bet-tracker-service/common/errors/error-match-in-use';
import { BookmakerRepository } from './services/bet-tracker-service/repositories/bookmaker.repository';
import { TipsterRepository } from './services/bet-tracker-service/repositories/tipster.repository';
import { CompetitionRepository } from './services/bet-tracker-service/repositories/competition.repository';
import { SportRepository } from './services/bet-tracker-service/repositories/sport.repository';
import { MarketRepository } from './services/bet-tracker-service/repositories/market.repository';
import { ErrorBookmakerInUse } from './services/bet-tracker-service/common/errors/error-bookmaker-in-use';
import { ErrorTipsterInUse } from './services/bet-tracker-service/common/errors/error-tipster-in-use';
import { ErrorCompetitionInUse } from './services/bet-tracker-service/common/errors/error-competition-in-use';
import { ErrorSportInUse } from './services/bet-tracker-service/common/errors/error-sport-in-use';
import { ErrorMarketInUse } from './services/bet-tracker-service/common/errors/error-market-in-use';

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

  srv.on('DELETE', 'Bets', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      await SelectionRepository.deleteSelectionsForBet(id);
      await BetRepository.deleteBet(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Teams', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await TeamRepository.getMatchCountByTeamId(id);
      if (count > 0) throw new ErrorTeamInUse();
      await TeamRepository.deleteTeam(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Matches', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await MatchRepository.getSelectionCountByMatchId(id);
      if (count > 0) throw new ErrorMatchInUse();
      await MatchRepository.deleteMatch(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Bookmakers', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await BookmakerRepository.getBetCountByBookmakerId(id);
      if (count > 0) throw new ErrorBookmakerInUse();
      await BookmakerRepository.deleteBookmaker(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Tipsters', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await TipsterRepository.getBetCountByTipsterId(id);
      if (count > 0) throw new ErrorTipsterInUse();
      await TipsterRepository.deleteTipster(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Competitions', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await CompetitionRepository.getUsageCountByCompetitionId(id);
      if (count > 0) throw new ErrorCompetitionInUse();
      await CompetitionRepository.deleteCompetition(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Sports', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await SportRepository.getSelectionCountBySportId(id);
      if (count > 0) throw new ErrorSportInUse();
      await SportRepository.deleteSport(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });

  srv.on('DELETE', 'Markets', async (req: any) => {
    try {
      const id: string = req.params[0].ID;
      const count = await MarketRepository.getSelectionCountByMarketId(id);
      if (count > 0) throw new ErrorMarketInUse();
      await MarketRepository.deleteMarket(id);
    } catch (error: any) {
      ErrorHandling.handleError(error, (code, msg) => req.error(code, msg));
    }
  });
};
