import BetSettlementValidation from '../../business-rules/bet-settlement-validation';
import BetResultComputation from '../../business-rules/bet-result-computation';
import { BetRepository } from '../../repositories/bet.repository';
import { SelectionRepository } from '../../repositories/selection.repository';

type SelectionUpdate = { id: string; result: string };

const OnUpdateBetResultHandler = {
  // Validates selections, computes bet result, persists all updates, returns the settled bet
  async settle(betId: string, selections: SelectionUpdate[]): Promise<unknown> {
    const bet = await BetRepository.getBetWithSelections(betId);
    BetSettlementValidation.validate(betId, selections, bet);
    const result = BetResultComputation.compute((bet as any).betType, selections);
    await SelectionRepository.updateSelectionResults(selections);
    await BetRepository.settleBet(betId, result, new Date().toISOString());
    return BetRepository.getBetById(betId);
  },
};

export default OnUpdateBetResultHandler;
