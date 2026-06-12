import { HttpStatusCode } from 'axios';
import { BusinessError } from '../../../../error-handling/error-handling';
import { REFERENCE_DATA_MESSAGES } from '../response-messages';

export class ErrorMarketInUse extends BusinessError {
  // 409: market is referenced by one or more selections
  constructor() {
    super(HttpStatusCode.Conflict, REFERENCE_DATA_MESSAGES.MARKET_IN_USE);
  }
}
