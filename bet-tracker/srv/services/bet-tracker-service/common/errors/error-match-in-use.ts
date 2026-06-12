import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorMatchInUse extends BusinessError {
  // 409: match is referenced by one or more selections
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.MATCH_IN_USE);
  }
}
