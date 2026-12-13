import axios from 'axios';
import { z } from 'zod';

interface ApiErrorParams {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

const apiErrorBodySchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.unknown().optional(),
});

export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor({ status, code, message, details }: ApiErrorParams) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

export function isRateLimitedError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 429 || error.code === 'rate_limited');
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!axios.isAxiosError(error)) {
    return new ApiError({
      status: 0,
      code: 'unknown_error',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
  const status = error.response?.status ?? 0;
  if (status === 0) {
    return new ApiError({
      status: 0,
      code: 'network_error',
      message: error.message,
    });
  }
  const body = apiErrorBodySchema.safeParse(error.response?.data);
  if (body.success) {
    return new ApiError({
      status,
      code: body.data.code,
      message: body.data.message,
      details: body.data.details,
    });
  }
  return new ApiError({
    status,
    code: `http_${status}`,
    message: error.message,
  });
}
