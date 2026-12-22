import { ErrorBankrollNotFound } from '../../common/errors/error-bankroll-not-found';
import DashboardStats, { DashboardFilters } from '../../business-rules/dashboard-stats';
import { BankrollRepository } from '../../repositories/bankroll.repository';

const GetDashboardStatsHandler = {
  // Fetches bankroll (404 if missing) + its deeply-expanded bets, then delegates
  // to the DashboardStats rule which mirrors the frontend computation.
  async get(bankrollID: string, filters: DashboardFilters): Promise<unknown> {
    const bankroll = await BankrollRepository.getBankrollById(bankrollID);
    if (!bankroll) throw new ErrorBankrollNotFound();

    const bets = await BankrollRepository.getBetsWithDashboardExpands(bankrollID);

    return DashboardStats.compute(bets, bankroll, filters);
  },
};

export default GetDashboardStatsHandler;
