import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { BET_RESPONSE_MESSAGES } from '../response-messages';

export class ErrorNoSelections extends BusinessError {
  constructor() {
    super(HttpStatusCode.BadRequest, BET_RESPONSE_MESSAGES.NO_SELECTIONS);
  }
}
