import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorForbiddenBankroll extends BusinessError {
  constructor() {
    super(HttpStatusCode.Forbidden, BET_RESPONSE_MESSAGES.FORBIDDEN_BANKROLL);
  }
}
