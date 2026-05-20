import { ErrorBankrollNotFound } from '../../common/errors/error-bankroll-not-found';
import BankrollStatsRule from '../../business-rules/bankroll-stats';
import { BankrollRepository } from '../../repositories/bankroll.repository';

const GetBankrollStatsHandler = {
  // Fetches bankroll + bets + lookups, computes stats, throws 404 if bankroll absent
  async get(bankrollID: string): Promise<unknown> {
    const bankroll  = await BankrollRepository.getBankrollById(bankrollID);
    if (!bankroll) throw new ErrorBankrollNotFound();

    const bets       = await BankrollRepository.getBetsByBankrollId(bankrollID);
    const tipsters   = await BankrollRepository.getAllTipsters();
    const bookmakers = await BankrollRepository.getAllBookmakers();

    return BankrollStatsRule.compute(bankroll, bets, tipsters, bookmakers);
  },
};

export default GetBankrollStatsHandler;
