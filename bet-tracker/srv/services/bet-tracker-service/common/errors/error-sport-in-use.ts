import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorSportInUse extends BusinessError {
  // 409: sport is referenced by one or more selections
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.SPORT_IN_USE);
  }
}
