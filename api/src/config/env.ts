import { z } from 'zod';

export const ENV = Symbol('ENV');

const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);

function commaList(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

const resumeModelProviders = [
  'amazon',
  'anthropic',
  'meta',
  'mistral',
  'qwen',
  'deepseek',
  'openai',
  'nvidia',
  'google',
  'moonshot',
  'moonshotai',
  'minimax',
  'zai',
  'xai',
];
const resumeModelIdPattern = new RegExp(
  `^(us\\.[a-z0-9-]+\\.|(?:${resumeModelProviders.join('|')})\\.)[A-Za-z0-9._:-]+$`,
);

const logLevels = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3333),
    DATABASE_URL: z.url(),
    JWT_SECRET: z.string().min(32),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    AUTH_COOKIE_DOMAIN: z.string().optional(),
    AUTH_COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    AUTH_REFRESH_COOKIE_PATH: z
      .string()
      .regex(/^\//, 'AUTH_REFRESH_COOKIE_PATH must start with /')
      .default('/auth'),
    CORS_ORIGIN: z.string().optional().transform(commaList),
    APP_URL: z.url().default('http://127.0.0.1:5180'),
    ADMIN_URL: z.url().default('http://127.0.0.1:5181'),
    ADMIN_ORIGINS: z.string().optional().transform(commaList),
    ADMIN_COOKIE_PATH: z
      .string()
      .regex(/^\//, 'ADMIN_COOKIE_PATH must start with /')
      .default('/admin'),
    ADMIN_GOOGLE_REDIRECT_URI: z.url().optional(),
    ADMIN_MFA_ENCRYPTION_KEY: z
      .string()
      .regex(/^[0-9a-fA-F]{64}$/, 'ADMIN_MFA_ENCRYPTION_KEY must be 64 hex characters')
      .optional(),
    GOOGLE_CLIENT_ID: z.string().min(1).optional(),
    GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
    GOOGLE_REDIRECT_URI: z.url().optional(),
    GITHUB_CLIENT_ID: z.string().min(1).optional(),
    GITHUB_CLIENT_SECRET: z.string().min(1).optional(),
    GITHUB_REDIRECT_URI: z.url().optional(),
    LOG_LEVEL: z.enum(logLevels).default('info'),
    PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(60),
    PLAN_PRICE_CENTS: z.coerce.number().int().positive().default(1990),
    S3_ENDPOINT: z.url().default('http://127.0.0.1:9000'),
    S3_REGION: z.string().min(1).default('us-east-1'),
    S3_BUCKET: z.string().min(1).default('nortly'),
    S3_ACCESS_KEY_ID: z.string().min(1).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    S3_FORCE_PATH_STYLE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    JOBS_ENABLED: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    RATE_LIMIT_ENABLED: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    STORAGE_PUBLIC_URL: z.url().default('http://127.0.0.1:9000/nortly'),
    RESUME_ANALYZER: z.enum(['heuristic', 'bedrock']).default('heuristic'),
    BEDROCK_REGION: z.string().min(1).default('us-east-2'),
    RESUME_MODEL_ID: z.string().min(1).optional(),
    RESUME_AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  })
  .superRefine((env, context) => {
    if (env.RESUME_ANALYZER === 'bedrock' && env.RESUME_MODEL_ID === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['RESUME_MODEL_ID'],
        message: 'RESUME_MODEL_ID is required when RESUME_ANALYZER is bedrock',
      });
    }
    if (env.NODE_ENV === 'production' && env.RESUME_ANALYZER !== 'bedrock') {
      context.addIssue({
        code: 'custom',
        path: ['RESUME_ANALYZER'],
        message: 'RESUME_ANALYZER must be bedrock in production',
      });
    }
    if (env.RESUME_MODEL_ID !== undefined && !resumeModelIdPattern.test(env.RESUME_MODEL_ID)) {
      context.addIssue({
        code: 'custom',
        path: ['RESUME_MODEL_ID'],
        message:
          'RESUME_MODEL_ID must be a us.* inference profile or a <provider>.<model> on-demand id',
      });
    }
    if (env.NODE_ENV === 'production') {
      for (const key of ['S3_ENDPOINT', 'STORAGE_PUBLIC_URL'] as const) {
        if (loopbackHosts.has(new URL(env[key]).hostname)) {
          context.addIssue({
            code: 'custom',
            path: [key],
            message: `${key} must be set to a non-local address in production`,
          });
        }
      }
    }
    if ((env.S3_ACCESS_KEY_ID === undefined) !== (env.S3_SECRET_ACCESS_KEY === undefined)) {
      const missing =
        env.S3_ACCESS_KEY_ID === undefined ? 'S3_ACCESS_KEY_ID' : 'S3_SECRET_ACCESS_KEY';
      context.addIssue({
        code: 'custom',
        path: [missing],
        message: `${missing} is required when the other S3 key is set`,
      });
    }
    if (env.NODE_ENV === 'production' && !env.AUTH_COOKIE_SECURE) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_COOKIE_SECURE'],
        message: 'AUTH_COOKIE_SECURE must be true in production',
      });
    }
    if (env.NODE_ENV === 'production' && env.ADMIN_MFA_ENCRYPTION_KEY === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['ADMIN_MFA_ENCRYPTION_KEY'],
        message: 'ADMIN_MFA_ENCRYPTION_KEY is required in production',
      });
    }
  })
  .transform((env) => ({
    ...env,
    ADMIN_ORIGINS:
      env.ADMIN_ORIGINS.length > 0 ? env.ADMIN_ORIGINS : [new URL(env.ADMIN_URL).origin],
  }));

export type Env = z.output<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const defined = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ''),
  );
  const result = envSchema.safeParse(defined);
  if (!result.success) {
    throw new Error(`Invalid environment:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
