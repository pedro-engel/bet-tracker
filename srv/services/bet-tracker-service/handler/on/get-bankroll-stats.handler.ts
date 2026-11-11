import { ErrorBankrollNotFound } from '../../common/errors/error-bankroll-not-found';
import BankrollStatsRule from '../../business-rules/bankroll-stats';
import { BankrollRepository } from '../../repositories/bankroll.repository';

const GetBankrollStatsHandler = {
  // Fetches bankroll + bets + filtered lookups, computes stats, throws 404 if bankroll absent
  async get(bankrollID: string): Promise<unknown> {
    const bankroll = await BankrollRepository.getBankrollById(bankrollID);
    if (!bankroll) throw new ErrorBankrollNotFound();

    const bets = await BankrollRepository.getBetsByBankrollId(bankrollID);

    const tipsterIds   = [...new Set(bets.map((b: any) => b.tipster_ID).filter(Boolean))];
    const bookmakerIds = [...new Set(bets.map((b: any) => b.bookmaker_ID).filter(Boolean))];

    const tipsters   = await BankrollRepository.getTipstersByIds(tipsterIds);
    const bookmakers = await BankrollRepository.getBookmakersByIds(bookmakerIds);

    return BankrollStatsRule.compute(bankroll, bets, tipsters, bookmakers);
  },
};

export default GetBankrollStatsHandler;
