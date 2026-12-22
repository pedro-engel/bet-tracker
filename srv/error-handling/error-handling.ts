import { HttpStatusCode } from 'axios';
import { randomUUID } from 'crypto';
import { ReqError } from './types/error';

export abstract class BusinessError extends Error {
  constructor(public readonly httpStatusCode: number, message: string) {
    super(message);
  }
}

// Generic message returned to clients for unexpected errors; details go to the log only
const GENERIC_ERROR_MESSAGE = 'An unexpected error occurred';

export const ErrorHandling = {
  handleError(error: Error | BusinessError, cb: ReqError): void {
    if (error instanceof BusinessError) {
      cb(error.httpStatusCode, error.message);
      return;
    }

    // Unexpected error: log the full detail server-side under a correlation ID,
    // but never leak error.message (which may expose internals) to the client.
    const correlationId = randomUUID();
    console.error(`[error ${correlationId}]`, error);
    cb(HttpStatusCode.InternalServerError, `${GENERIC_ERROR_MESSAGE} (ref: ${correlationId})`);
  },
};
