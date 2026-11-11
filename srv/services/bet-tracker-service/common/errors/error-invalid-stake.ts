import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorInvalidStake extends BusinessError {
  constructor() {
    super(HttpStatusCode.BadRequest, BET_RESPONSE_MESSAGES.INVALID_STAKE);
  }
}
