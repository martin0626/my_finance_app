import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError, type DomainErrorKind } from './domain-error.js';
import type { ErrorResponse } from './error.schemas.js';

const STATUS_BY_KIND: Record<DomainErrorKind, HttpStatus> = {
  invalid: HttpStatus.BAD_REQUEST,
  unauthenticated: HttpStatus.UNAUTHORIZED,
  forbidden: HttpStatus.FORBIDDEN,
  not_found: HttpStatus.NOT_FOUND,
  conflict: HttpStatus.CONFLICT,
};

const CODE_BY_STATUS: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'bad_request',
  [HttpStatus.UNAUTHORIZED]: 'unauthenticated',
  [HttpStatus.FORBIDDEN]: 'forbidden',
  [HttpStatus.NOT_FOUND]: 'not_found',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'payload_too_large',
  [HttpStatus.TOO_MANY_REQUESTS]: 'rate_limited',
};

/**
 * Describes an unexpected error for the log. Database errors can quote query
 * arguments or row contents, which may be amounts or notes, so their message
 * is left out.
 */
export function describeUnexpectedError(error: unknown) {
  if (!(error instanceof Error)) return { type: typeof error };

  const code = 'code' in error ? error.code : undefined;
  const frames = error.stack
    ?.split('\n')
    .filter((line) => /^\s+at /.test(line))
    .join('\n');
  const isDatabaseError =
    error.name.startsWith('Prisma') || error.name === 'DriverAdapterError';

  return {
    type: error.name,
    ...(code !== undefined && { code }),
    ...(!isDatabaseError && { message: error.message }),
    stack: frames,
  };
}

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(ErrorFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toResponse(exception);

    if (response.headersSent) {
      response.end();
      return;
    }
    response.status(status).json(body);
  }

  private toResponse(exception: unknown): {
    status: number;
    body: ErrorResponse;
  } {
    if (exception instanceof DomainError) {
      const { kind, code, message, details } = exception;
      return {
        status: STATUS_BY_KIND[kind],
        body: { code, message, ...(details !== undefined && { details }) },
      };
    }

    if (exception instanceof HttpException && exception.getStatus() < 500) {
      const status = exception.getStatus();
      return {
        status,
        body: {
          code: CODE_BY_STATUS[status] ?? 'request_failed',
          message: exception.message,
        },
      };
    }

    this.logger.error({
      msg: 'Unexpected error',
      error: describeUnexpectedError(exception),
    });
    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: { code: 'internal_error', message: 'Something went wrong' },
    };
  }
}
