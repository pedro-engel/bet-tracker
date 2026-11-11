import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorBookmakerHasLinkedBets extends BusinessError {
  // 422: bookmaker has bets linked to it
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.BOOKMAKER_HAS_LINKED_BETS);
  }
}
