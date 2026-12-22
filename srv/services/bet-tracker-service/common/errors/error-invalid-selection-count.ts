import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorInvalidSelectionCount extends BusinessError {
  // 400: the number of selections does not match the bet type, or exceeds the hard cap
  constructor(message: string) {
    super(HttpStatusCode.BadRequest, message);
  }
}
