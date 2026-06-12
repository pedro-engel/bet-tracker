import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorBookmakerInUse extends BusinessError {
  // 409: bookmaker is referenced by one or more bets
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.BOOKMAKER_IN_USE);
  }
}
