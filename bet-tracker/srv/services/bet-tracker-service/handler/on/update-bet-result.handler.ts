import BetSettlementValidation from '../../business-rules/bet-settlement-validation';
import BetResultComputation from '../../business-rules/bet-result-computation';
import CapitalComputation from '../../business-rules/capital-computation';
import { BetRepository } from '../../repositories/bet.repository';
import { BankrollRepository } from '../../repositories/bankroll.repository';
import { SelectionRepository } from '../../repositories/selection.repository';

type SelectionUpdate = { id: string; result: string };

const OnUpdateBetResultHandler = {
  // Validates selections, computes bet result, persists updates, and adjusts bankroll capital
  async settle(betId: string, selections: SelectionUpdate[]): Promise<unknown> {
    const bet = await BetRepository.getBetWithSelections(betId);
    BetSettlementValidation.validate(betId, selections, bet);

    // Capture financials before settling so we can reverse any previous capital impact
    const financials = await BetRepository.getBetFinancials(betId);

    const result = BetResultComputation.compute((bet as any).betType, selections);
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
