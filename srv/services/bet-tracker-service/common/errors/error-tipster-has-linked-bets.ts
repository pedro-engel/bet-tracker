import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorTipsterHasLinkedBets extends BusinessError {
  // 422: tipster has bets linked to it
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.TIPSTER_HAS_LINKED_BETS);
  }
}
