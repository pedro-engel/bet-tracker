import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorCompetitionHasLinkedBets extends BusinessError {
  // 422: competition has bets linked via selections (direct or via match)
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.COMPETITION_HAS_LINKED_BETS);
  }
}
