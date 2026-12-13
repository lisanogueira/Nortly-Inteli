import {
  AppError,
  ConflictError,
  ForbiddenError,
  GoneError,
  NotFoundError,
  PayloadTooLargeError,
  PaymentRequiredError,
  UnauthorizedError,
  UnprocessableError,
  UnsupportedMediaTypeError,
  ValidationError,
} from './app-error';

it('describes an unprocessable business rule', () => {
  const error = new UnprocessableError('x', 'X');
  expect(error).toBeInstanceOf(AppError);
  expect(error.status).toBe(422);
  expect(error.code).toBe('x');
  expect(error.message).toBe('X');
  expect(error.details).toBeUndefined();
});

it('describes an invalid body', () => {
  const error = new ValidationError([]);
  expect(error).toBeInstanceOf(AppError);
  expect(error.status).toBe(422);
  expect(error.code).toBe('invalid_body');
  expect(error.message).toBe('Invalid request body');
  expect(error.details).toEqual([]);
});

it('maps each subclass to its status', () => {
  expect(new NotFoundError('Missing')).toMatchObject({
    status: 404,
    code: 'not_found',
    message: 'Missing',
  });
  expect(new UnauthorizedError('invalid_credentials', 'Bad login')).toMatchObject({
    status: 401,
    code: 'invalid_credentials',
  });
  expect(new ForbiddenError('forbidden', 'Forbidden')).toMatchObject({
    status: 403,
    code: 'forbidden',
  });
  expect(new ConflictError('email_taken', 'Email taken')).toMatchObject({
    status: 409,
    code: 'email_taken',
  });
});

it('lets a NotFoundError carry a specific code', () => {
  expect(new NotFoundError('Plan not found', 'plan_not_found')).toMatchObject({
    status: 404,
    code: 'plan_not_found',
    message: 'Plan not found',
  });
});

it('describes a gone resource', () => {
  expect(new GoneError('room_cancelled', 'Cancelled')).toMatchObject({
    status: 410,
    code: 'room_cancelled',
    message: 'Cancelled',
  });
});

it('describes a payment required error', () => {
  expect(new PaymentRequiredError('payment_refused', 'Payment refused')).toMatchObject({
    status: 402,
    code: 'payment_refused',
    message: 'Payment refused',
  });
});

it('describes a payload too large error', () => {
  expect(new PayloadTooLargeError('file_too_large', 'File larger than 5 MB')).toMatchObject({
    status: 413,
    code: 'file_too_large',
    message: 'File larger than 5 MB',
  });
});

it('describes an unsupported media type error', () => {
  expect(new UnsupportedMediaTypeError('unsupported_file', 'Send a PDF')).toMatchObject({
    status: 415,
    code: 'unsupported_file',
    message: 'Send a PDF',
  });
});
