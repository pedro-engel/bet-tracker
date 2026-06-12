import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorCompetitionInUse extends BusinessError {
  // 409: competition is referenced by one or more matches or selections
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.COMPETITION_IN_USE);
  }
}
