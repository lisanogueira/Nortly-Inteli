import {
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { AppError, ConflictError, RateLimitedError, ValidationError } from './app-error';
import { HttpExceptionFilter, type ErrorLogger } from './http-exception.filter';

interface Captured {
  status?: number;
  body?: unknown;
  headers: Record<string, string>;
}

function createHost(captured: Captured): ArgumentsHost {
  const reply = {
    status(code: number) {
      captured.status = code;
      return reply;
    },
    header(name: string, value: string) {
      captured.headers[name] = value;
      return reply;
    },
    send(body: unknown) {
      captured.body = body;
      return reply;
    },
  };
  return new ExecutionContextHost([{}, reply]);
}

function setup() {
  const logger: ErrorLogger = { error: vi.fn() };
  const captured: Captured = { headers: {} };
  return { logger, captured, filter: new HttpExceptionFilter(logger), host: createHost(captured) };
}

it('formats an AppError with its status, code and details', () => {
  const { filter, host, captured, logger } = setup();
  filter.catch(new ValidationError([{ path: ['name'] }]), host);
  expect(captured.status).toBe(422);
  expect(captured.body).toEqual({
    code: 'invalid_body',
    message: 'Invalid request body',
    details: [{ path: ['name'] }],
  });
  expect(logger.error).not.toHaveBeenCalled();
});

it('omits details when the AppError has none', () => {
  const { filter, host, captured } = setup();
  filter.catch(new ConflictError('email_taken', 'Email taken'), host);
  expect(captured.status).toBe(409);
  expect(captured.body).toEqual({ code: 'email_taken', message: 'Email taken' });
});

it('formats a Nest HttpException as http_<status>', () => {
  const { filter, host, captured } = setup();
  filter.catch(new NotFoundException('Cannot GET /nope'), host);
  expect(captured.status).toBe(404);
  expect(captured.body).toEqual({ code: 'http_404', message: 'Cannot GET /nope' });
});

it('keeps the status of a client error raised by fastify', () => {
  const { filter, host, captured } = setup();
  const error = Object.assign(new Error('Body is not valid JSON'), { statusCode: 400 });
  filter.catch(error, host);
  expect(captured.status).toBe(400);
  expect(captured.body).toEqual({ code: 'http_400', message: 'Body is not valid JSON' });
});

it('hides unknown errors behind a logged 500', () => {
  const { filter, host, captured, logger } = setup();
  const error = new Error('database exploded');
  filter.catch(error, host);
  expect(captured.status).toBe(500);
  expect(captured.body).toEqual({ code: 'internal_error', message: 'Internal server error' });
  expect(logger.error).toHaveBeenCalledWith({ err: error }, 'Unhandled error');
});

it('hides the message of a server-side HttpException but logs it', () => {
  const { filter, host, captured, logger } = setup();
  const error = new InternalServerErrorException('connect ECONNREFUSED 10.0.0.5:5432');
  filter.catch(error, host);
  expect(captured.status).toBe(500);
  expect(captured.body).toEqual({ code: 'http_500', message: 'Internal server error' });
  expect(logger.error).toHaveBeenCalledWith({ err: error }, 'Unhandled error');
});

it('hides the message of a server-side AppError', () => {
  const { filter, host, captured } = setup();
  filter.catch(new AppError(503, 'provider_down', 'token sk_live_123 rejected', { raw: 1 }), host);
  expect(captured.status).toBe(503);
  expect(captured.body).toEqual({ code: 'provider_down', message: 'Internal server error' });
});

it('keeps the status of other server-side HttpExceptions', () => {
  const { filter, host, captured, logger } = setup();
  filter.catch(new HttpException('Bad gateway', 502), host);
  expect(captured.status).toBe(502);
  expect(captured.body).toEqual({ code: 'http_502', message: 'Internal server error' });
  expect(logger.error).toHaveBeenCalledTimes(1);
});

it('sends Retry-After for a rate limited error that carries one', () => {
  const { filter, host, captured } = setup();
  filter.catch(new RateLimitedError(42), host);
  expect(captured.status).toBe(429);
  expect(captured.body).toEqual({ code: 'rate_limited', message: 'Too many requests' });
  expect(captured.headers).toEqual({ 'retry-after': '42' });
});
