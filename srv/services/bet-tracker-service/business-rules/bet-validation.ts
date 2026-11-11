import { ErrorInvalidStake } from '../common/errors/error-invalid-stake';
import { ErrorNoSelections } from '../common/errors/error-no-selections';

const BetValidation = {
  validateStake(stake: number): void {
    if (!stake || stake <= 0) throw new ErrorInvalidStake();
  },
  validateSelections(selections: unknown[]): void {
    if (!selections?.length) throw new ErrorNoSelections();
  },
};
export default BetValidation;
