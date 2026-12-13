export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, code = 'not_found') {
    super(404, code, message);
  }
}

export class UnauthorizedError extends AppError {
  constructor(code: string, message: string) {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(code: string, message: string) {
    super(403, code, message);
  }
}

export class GoneError extends AppError {
  constructor(code: string, message: string) {
    super(410, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

export class UnprocessableError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(422, code, message, details);
  }
}

export class ValidationError extends AppError {
  constructor(details: unknown, code = 'invalid_body', message = 'Invalid request body') {
    super(422, code, message, details);
  }
}

export class PaymentRequiredError extends AppError {
  constructor(code: string, message: string) {
    super(402, code, message);
  }
}

export class RateLimitedError extends AppError {
  constructor(readonly retryAfterSeconds?: number) {
    super(429, 'rate_limited', 'Too many requests');
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(code: string, message: string) {
    super(413, code, message);
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(code: string, message: string) {
    super(415, code, message);
  }
}

export class AiUnavailableError extends AppError {
  constructor() {
    super(503, 'ai_unavailable', 'The AI provider is not available');
  }
}
