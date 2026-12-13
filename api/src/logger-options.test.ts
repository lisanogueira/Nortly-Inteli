import { Writable } from 'node:stream';
import pino from 'pino';
import { createPinoHttpOptions } from './logger-options';

function capture() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      lines.push(chunk.toString());
      callback();
    },
  });
  return { lines, stream };
}

it('redacts cookies and set-cookie headers', () => {
  const options = createPinoHttpOptions({ LOG_LEVEL: 'info' });
  const { lines, stream } = capture();
  const logger = pino({ redact: options.redact }, stream);
  logger.info({
    req: {
      headers: {
        cookie: 'nortly_access=secret-jwt',
        authorization: 'Bearer secret',
        'x-admin-csrf': 'secret-csrf',
      },
    },
    res: { headers: { 'set-cookie': ['nortly_refresh=secret-refresh'] } },
  });
  const output = lines.join('');
  expect(output).not.toContain('secret');
  expect(output).toContain('[Redacted]');
});

it('masks the token query string of any url', () => {
  const options = createPinoHttpOptions({ LOG_LEVEL: 'info' });
  expect(
    options.serializers.req({ method: 'GET', url: '/redefinir-senha?token=raw-token&x=1' }),
  ).toEqual({ method: 'GET', url: '/redefinir-senha?token=[REDACTED]&x=1' });
  expect(options.serializers.req({ url: '/a?x=1&token=abc#top' })).toEqual({
    url: '/a?x=1&token=[REDACTED]#top',
  });
  expect(options.serializers.req({ url: '/auth/me' })).toEqual({ url: '/auth/me' });
});

it('generates a request id and honours the configured level', () => {
  const options = createPinoHttpOptions({ LOG_LEVEL: 'warn' });
  expect(options.level).toBe('warn');
  expect(options.genReqId()).toMatch(/^[0-9a-z]{26}$/);
});

it('masks invite, code and state query params', () => {
  const options = createPinoHttpOptions({ LOG_LEVEL: 'info' });
  expect(
    options.serializers.req({
      url: '/admin/auth/google/start?invite=raw-invite&x=1',
    }),
  ).toEqual({ url: '/admin/auth/google/start?invite=[REDACTED]&x=1' });
  expect(
    options.serializers.req({
      url: '/auth/oauth/google/callback?code=abc&state=xyz&error=denied',
    }),
  ).toEqual({ url: '/auth/oauth/google/callback?code=[REDACTED]&state=[REDACTED]&error=denied' });
});

it('does not mask params that only end like a sensitive name', () => {
  const options = createPinoHttpOptions({ LOG_LEVEL: 'info' });
  expect(options.serializers.req({ url: '/a?zipcode=1&mystate=2' })).toEqual({
    url: '/a?zipcode=1&mystate=2',
  });
});
