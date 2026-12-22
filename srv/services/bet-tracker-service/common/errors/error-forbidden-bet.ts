import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorForbiddenBet extends BusinessError {
  constructor() {
    super(HttpStatusCode.Forbidden, BET_RESPONSE_MESSAGES.FORBIDDEN_BET);
  }
}
