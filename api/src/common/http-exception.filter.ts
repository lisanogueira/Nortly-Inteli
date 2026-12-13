import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { PinoLogger } from 'nestjs-pino';
import { AppError, RateLimitedError } from './app-error';

interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export type ErrorLogger = Pick<PinoLogger, 'error'>;

interface HttpReply {
  status(code: number): HttpReply;
  header(name: string, value: string): HttpReply;
  send(body: unknown): unknown;
}

interface ErrorResponse {
  status: number;
  body: ApiErrorBody;
  log: boolean;
}

const internalError: ErrorResponse = {
  status: HttpStatus.INTERNAL_SERVER_ERROR,
  body: { code: 'internal_error', message: 'Internal server error' },
  log: true,
};

function clientErrorStatus(exception: unknown): number | null {
  if (!(exception instanceof Error) || !('statusCode' in exception)) return null;
  const { statusCode } = exception;
  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
    ? statusCode
    : null;
}

function toErrorResponse(exception: unknown): ErrorResponse {
  if (exception instanceof AppError) {
    const body: ApiErrorBody = { code: exception.code, message: exception.message };
    if (exception.details !== undefined) body.details = exception.details;
    return { status: exception.status, body, log: exception.status >= 500 };
  }
  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    return {
      status,
      body: { code: `http_${status}`, message: exception.message },
      log: status >= 500,
    };
  }
  const status = clientErrorStatus(exception);
  if (status !== null && exception instanceof Error) {
    return { status, body: { code: `http_${status}`, message: exception.message }, log: false };
  }
  return internalError;
}

function hideServerErrors(response: ErrorResponse): ErrorResponse {
  if (response.status < 500) return response;
  return {
    ...response,
    body: { code: response.body.code, message: internalError.body.message },
    log: true,
  };
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: ErrorLogger) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = hideServerErrors(toErrorResponse(exception));
    if (response.log) this.logger.error({ err: exception }, 'Unhandled error');
    const reply = host.switchToHttp().getResponse<HttpReply>();
    if (exception instanceof RateLimitedError && exception.retryAfterSeconds !== undefined) {
      reply.header('retry-after', String(exception.retryAfterSeconds));
    }
    reply.status(response.status).send(response.body);
  }
}
