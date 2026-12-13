import { stdSerializers } from 'pino';
import { newId } from './common/ids';
import type { Env } from './config/env';

export const redactedLogPaths = [
  'req.headers.cookie',
  'req.headers.authorization',
  'req.headers["x-admin-csrf"]',
  'res.headers["set-cookie"]',
];

const sensitiveQueryPattern = /([?&](?:token|invite|code|state)=)[^&#]*/g;

export interface SerializedRequest {
  url?: string;
}

export function maskTokenQuery<T extends SerializedRequest>(req: T): T {
  if (req.url !== undefined) {
    req.url = req.url.replace(sensitiveQueryPattern, '$1[REDACTED]');
  }
  return req;
}

export interface PinoHttpOptions {
  level: Env['LOG_LEVEL'];
  redact: string[];
  genReqId: () => string;
  serializers: { req: typeof maskTokenQuery; err: typeof stdSerializers.err };
}

export function createPinoHttpOptions(env: Pick<Env, 'LOG_LEVEL'>): PinoHttpOptions {
  return {
    level: env.LOG_LEVEL,
    redact: redactedLogPaths,
    genReqId: () => newId(),
    serializers: { req: maskTokenQuery, err: stdSerializers.err },
  };
}
