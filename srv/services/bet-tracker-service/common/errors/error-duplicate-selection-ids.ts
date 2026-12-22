import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorDuplicateSelectionIds extends BusinessError {
  constructor() {
    super(HttpStatusCode.BadRequest, BET_RESPONSE_MESSAGES.DUPLICATE_SELECTION_IDS);
  }
}
