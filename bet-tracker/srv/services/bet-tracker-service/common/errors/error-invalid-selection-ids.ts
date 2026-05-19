import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorInvalidSelectionIds extends BusinessError {
  // 422: payload IDs don't exactly match the bet's selection IDs
  constructor() {
    super(HttpStatusCode.UnprocessableEntity, BET_RESPONSE_MESSAGES.INVALID_SELECTION_IDS);
  }
}
