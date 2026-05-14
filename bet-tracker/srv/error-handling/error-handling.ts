import { HttpStatusCode } from 'axios';
import { ReqError } from './types/error';

export abstract class BusinessError extends Error {
  constructor(public readonly httpStatusCode: number, message: string) {
    super(message);
  }
}

export const ErrorHandling = {
  handleError(error: Error | BusinessError, cb: ReqError): void {
    if (error instanceof BusinessError) {
      cb(error.httpStatusCode, error.message);
      return;
    }
    cb(HttpStatusCode.InternalServerError, error.message);
  },
};
