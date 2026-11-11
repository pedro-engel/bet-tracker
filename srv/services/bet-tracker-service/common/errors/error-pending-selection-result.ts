import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorPendingSelectionResult extends BusinessError {
  // 422: caller passed PENDING as a selection result, which is not a valid settlement value
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.SELECTION_RESULT_CANNOT_BE_PENDING);
  }
}
