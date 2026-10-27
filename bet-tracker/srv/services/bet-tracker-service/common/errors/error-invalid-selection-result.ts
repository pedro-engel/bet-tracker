import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorInvalidSelectionResult extends BusinessError {
  // 422: caller passed a result value that is not a recognised settlement result
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.INVALID_SELECTION_RESULT);
  }
}
