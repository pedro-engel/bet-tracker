import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorTeamHasLinkedMatches extends BusinessError {
  // 422: team is used as home or away in at least one match
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.TEAM_HAS_LINKED_MATCHES);
  }
}
