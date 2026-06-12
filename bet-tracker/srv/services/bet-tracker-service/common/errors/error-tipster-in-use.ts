import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorTipsterInUse extends BusinessError {
  // 409: tipster is referenced by one or more bets
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.TIPSTER_IN_USE);
  }
}
