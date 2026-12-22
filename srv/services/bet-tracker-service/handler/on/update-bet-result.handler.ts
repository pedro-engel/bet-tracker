import BetSettlementValidation from '../../business-rules/bet-settlement-validation';
import BetResultComputation from '../../business-rules/bet-result-computation';
import CapitalComputation from '../../business-rules/capital-computation';
import OwnershipAuthorization from '../../business-rules/ownership-authorization';
import { BetRepository } from '../../repositories/bet.repository';
import { BankrollRepository } from '../../repositories/bankroll.repository';
import { SelectionRepository } from '../../repositories/selection.repository';

type SelectionUpdate = { id: string; result: string };
type AuthContext = { userId: string | null; isAdmin: boolean };
// Structural shape of a bet row with its inline selections; betType is always present on the Bets entity
type BetWithSelections = { betType: string; result: string; selections: Array<{ ID: string }> };

const OnUpdateBetResultHandler = {
  // Validates selections, computes bet result, persists updates, and adjusts bankroll capital
  async settle(betId: string, selections: SelectionUpdate[], auth: AuthContext): Promise<unknown> {
    await OwnershipAuthorization.assertBetOwner(betId, auth.userId, auth.isAdmin);

    const bet = await BetRepository.getBetWithSelections(betId) as BetWithSelections | null;
    BetSettlementValidation.validate(betId, selections, bet);

    // Capture financials before settling so we can reverse any previous capital impact
    const financials = await BetRepository.getBetFinancials(betId);

    // bet is non-null here: validate() throws ErrorBetNotFound if null
    const result = BetResultComputation.compute(bet!.betType, selections);
    await SelectionRepository.updateSelectionResults(selections);
    await BetRepository.settleBet(betId, result, new Date().toISOString());

    // Update bankroll capital: reverse old result delta, apply new result delta
    if (financials?.bankroll_ID) {
      const stake = Number(financials.stake);
      const potentialReturn = Number(financials.potentialReturn);
      const oldDelta = CapitalComputation.computeDelta(financials.result, stake, potentialReturn);
      const newDelta = CapitalComputation.computeDelta(result, stake, potentialReturn);
      const netDelta = -oldDelta + newDelta;
      if (netDelta !== 0) {
        await BankrollRepository.updateCurrentCapital(financials.bankroll_ID, netDelta);
      }
    }

    return BetRepository.getBetById(betId);
  },
};

export default OnUpdateBetResultHandler;

