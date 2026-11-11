import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBetNotFound extends BusinessError {
  // 404: bet ID does not exist
  constructor() {
    super(HttpStatusCode.NotFound, BET_RESPONSE_MESSAGES.BET_NOT_FOUND);
  }
}
