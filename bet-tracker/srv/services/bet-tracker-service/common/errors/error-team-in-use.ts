import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorTeamInUse extends BusinessError {
  // 409: team is referenced by one or more matches
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.TEAM_IN_USE);
  }
}
