import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBetAlreadySettled extends BusinessError {
  // 422: cannot re-settle a bet whose result is not PENDING
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.BET_ALREADY_SETTLED);
  }
}
