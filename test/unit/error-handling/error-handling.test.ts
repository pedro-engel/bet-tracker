import { describe, expect, it, jest, beforeEach, afterEach } from '@jest/globals';
import { HttpStatusCode } from 'axios';
import { BusinessError, ErrorHandling } from '../../../srv/error-handling/error-handling';

// Concrete BusinessError subclass for testing the business-error branch
class TestBusinessError extends BusinessError {
  constructor() {
    super(HttpStatusCode.BadRequest, 'a known business message');
  }
}

describe('ErrorHandling.handleError', () => {
  let consoleErrorSpy: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe('when the error is a BusinessError', () => {
    it('forwards the status code and the business message unchanged', () => {
      const cb = jest.fn();
      ErrorHandling.handleError(new TestBusinessError(), cb);

      expect(cb).toHaveBeenCalledWith(HttpStatusCode.BadRequest, 'a known business message');
    });

    it('does not log business errors as unexpected', () => {
      ErrorHandling.handleError(new TestBusinessError(), jest.fn());
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  describe('when the error is unexpected (not a BusinessError)', () => {
    it('returns a 500 status code', () => {
      const cb = jest.fn();
      ErrorHandling.handleError(new Error('SELECT * FROM internal secret'), cb);

      const [status] = cb.mock.calls[0];
      expect(status).toBe(HttpStatusCode.InternalServerError);
    });

    it('does not leak the original error message to the client', () => {
      const cb = jest.fn();
      const secret = 'connection refused at 10.0.0.5:5432 with user admin';
      ErrorHandling.handleError(new Error(secret), cb);

      const [, message] = cb.mock.calls[0];
      expect(message).not.toContain(secret);
      expect(message).toContain('An unexpected error occurred');
    });

    it('returns a correlation ref the client can quote', () => {
      const cb = jest.fn();
      ErrorHandling.handleError(new Error('boom'), cb);

      const [, message] = cb.mock.calls[0] as [number, string];
      expect(message).toMatch(/ref: [0-9a-f-]{36}/);
    });

    it('logs the full error server-side under the same correlation ref', () => {
      const cb = jest.fn();
      const original = new Error('boom');
      ErrorHandling.handleError(original, cb);

      const [, message] = cb.mock.calls[0] as [number, string];
      const ref = message.match(/ref: ([0-9a-f-]{36})/)?.[1];

      expect(consoleErrorSpy).toHaveBeenCalledWith(`[error ${ref}]`, original);
    });
  });
});
