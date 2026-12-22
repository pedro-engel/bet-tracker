import { BankrollRepository } from '../repositories/bankroll.repository';
import { BetRepository } from '../repositories/bet.repository';
import { ErrorForbiddenBankroll } from '../common/errors/error-forbidden-bankroll';
import { ErrorForbiddenBet } from '../common/errors/error-forbidden-bet';

// Ownership checks for unbound actions, which @restrict does not cover.
// Admins bypass the checks; everyone else may only act on their own data.
const OwnershipAuthorization = {
  // Throws ErrorForbiddenBankroll unless the user owns the bankroll (or is admin)
  async assertBankrollOwner(bankrollID: string, userId: string | null, isAdmin: boolean): Promise<void> {
    if (isAdmin) return;
    const owner = await BankrollRepository.getBankrollOwner(bankrollID);
    if (!userId || owner !== userId) throw new ErrorForbiddenBankroll();
  },

  // Throws ErrorForbiddenBet unless the user owns the bet (or is admin)
  async assertBetOwner(betID: string, userId: string | null, isAdmin: boolean): Promise<void> {
    if (isAdmin) return;
    const owner = await BetRepository.getBetOwner(betID);
    if (!userId || owner !== userId) throw new ErrorForbiddenBet();
  },
};

export default OwnershipAuthorization;
