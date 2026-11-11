import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBankrollNotFound extends BusinessError {
  // 404: bankroll ID does not exist
  constructor() {
    super(HttpStatusCode.NotFound, BET_RESPONSE_MESSAGES.BANKROLL_NOT_FOUND);
  }
}
