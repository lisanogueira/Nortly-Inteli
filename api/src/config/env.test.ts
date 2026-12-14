import { parseEnv } from './env';

const base = {
  DATABASE_URL: 'postgres://u:p@127.0.0.1:5432/nortly',
  JWT_SECRET: 'x'.repeat(32),
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
};

const bedrock = {
  RESUME_ANALYZER: 'bedrock',
  RESUME_MODEL_ID: 'us.anthropic.claude-haiku-5-5',
};

it('applies nortly defaults', () => {
  const env = parseEnv(base);
  expect(env.PORT).toBe(3333);
  expect(env.APP_URL).toBe('http://127.0.0.1:5180');
  expect(env.AUTH_REFRESH_COOKIE_PATH).toBe('/auth');
  expect(env.ACCESS_TOKEN_TTL_SECONDS).toBe(900);
  expect(env.REFRESH_TOKEN_TTL_DAYS).toBe(30);
  expect(env.PASSWORD_RESET_TTL_MINUTES).toBe(60);
  expect(env.PLAN_PRICE_CENTS).toBe(1990);
  expect(env.AUTH_COOKIE_SECURE).toBe(true);
  expect(env.TRUSTED_PROXY_HOPS).toBe(1);
});

it('rejects insecure cookies in production', () => {
  expect(() => parseEnv({ ...base, NODE_ENV: 'production', AUTH_COOKIE_SECURE: 'false' })).toThrow(
    /AUTH_COOKIE_SECURE/,
  );
});

it.each(['S3_ENDPOINT', 'STORAGE_PUBLIC_URL'])('rejects a loopback %s in production', (key) => {
  const production = {
    ...base,
    ...bedrock,
    NODE_ENV: 'production',
    S3_ENDPOINT: 'https://s3.nortly.dev',
    ADMIN_MFA_ENCRYPTION_KEY: 'f'.repeat(64),
  };
  const storage = { STORAGE_PUBLIC_URL: 'https://cdn.nortly.dev/nortly' };
  expect(() => parseEnv({ ...production, ...storage })).not.toThrow();
  expect(() => parseEnv({ ...production, ...storage, [key]: 'http://localhost:9000' })).toThrow(
    new RegExp(key),
  );
  const withDefault = Object.fromEntries(
    Object.entries({ ...production, ...storage }).filter(([name]) => name !== key),
  );
  expect(() => parseEnv(withDefault)).toThrow(new RegExp(key));
});

it('splits CORS_ORIGIN by comma', () => {
  expect(parseEnv({ ...base, CORS_ORIGIN: 'http://a.dev, http://b.dev' }).CORS_ORIGIN).toEqual([
    'http://a.dev',
    'http://b.dev',
  ]);
});

it('reads the plan price in cents', () => {
  expect(parseEnv({ ...base, PLAN_PRICE_CENTS: '2490' }).PLAN_PRICE_CENTS).toBe(2490);
  expect(() => parseEnv({ ...base, PLAN_PRICE_CENTS: '0' })).toThrow(/PLAN_PRICE_CENTS/);
});

it('applies storage defaults and requires credentials', () => {
  const env = parseEnv(base);
  expect(env.S3_ENDPOINT).toBe('http://127.0.0.1:9000');
  expect(env.S3_REGION).toBe('us-east-1');
  expect(env.S3_BUCKET).toBe('nortly');
  expect(env.S3_FORCE_PATH_STYLE).toBe(true);
  expect(env.STORAGE_PUBLIC_URL).toBe('http://127.0.0.1:9000/nortly');
  expect(() => parseEnv({ ...base, S3_ACCESS_KEY_ID: undefined })).toThrow(/S3_ACCESS_KEY_ID/);
  expect(() => parseEnv({ ...base, S3_SECRET_ACCESS_KEY: '' })).toThrow(/S3_SECRET_ACCESS_KEY/);
});

it('accepts no S3 keys so the default credential chain applies', () => {
  const env = parseEnv({ ...base, S3_ACCESS_KEY_ID: undefined, S3_SECRET_ACCESS_KEY: undefined });
  expect(env.S3_ACCESS_KEY_ID).toBeUndefined();
  expect(env.S3_SECRET_ACCESS_KEY).toBeUndefined();
});

it('runs jobs by default and lets them be switched off', () => {
  expect(parseEnv(base).JOBS_ENABLED).toBe(true);
  expect(parseEnv({ ...base, JOBS_ENABLED: 'false' }).JOBS_ENABLED).toBe(false);
});

it('enables the rate limit by default and lets it be switched off', () => {
  expect(parseEnv(base).RATE_LIMIT_ENABLED).toBe(true);
  expect(parseEnv({ ...base, RATE_LIMIT_ENABLED: 'false' }).RATE_LIMIT_ENABLED).toBe(false);
});

it('applies admin defaults', () => {
  const env = parseEnv(base);
  expect(env.ADMIN_URL).toBe('http://127.0.0.1:5181');
  expect(env.ADMIN_ORIGINS).toEqual(['http://127.0.0.1:5181']);
  expect(env.ADMIN_COOKIE_PATH).toBe('/admin');
  expect(env.ADMIN_GOOGLE_REDIRECT_URI).toBeUndefined();
  expect(env.ADMIN_MFA_ENCRYPTION_KEY).toBeUndefined();
});

it('splits ADMIN_ORIGINS by comma', () => {
  const env = parseEnv({ ...base, ADMIN_ORIGINS: 'https://admin.nortly.com.br, http://a.dev' });
  expect(env.ADMIN_ORIGINS).toEqual(['https://admin.nortly.com.br', 'http://a.dev']);
});

it('defaults ADMIN_ORIGINS to the origin of ADMIN_URL', () => {
  const env = parseEnv({ ...base, ADMIN_URL: 'https://admin.nortly.com.br/painel' });
  expect(env.ADMIN_ORIGINS).toEqual(['https://admin.nortly.com.br']);
});

it('requires ADMIN_COOKIE_PATH to start with /', () => {
  expect(parseEnv({ ...base, ADMIN_COOKIE_PATH: '/api/admin' }).ADMIN_COOKIE_PATH).toBe(
    '/api/admin',
  );
  expect(() => parseEnv({ ...base, ADMIN_COOKIE_PATH: 'admin' })).toThrow(/ADMIN_COOKIE_PATH/);
});

it('rejects a malformed ADMIN_MFA_ENCRYPTION_KEY', () => {
  expect(() => parseEnv({ ...base, ADMIN_MFA_ENCRYPTION_KEY: 'a'.repeat(63) })).toThrow(
    /ADMIN_MFA_ENCRYPTION_KEY/,
  );
  expect(() => parseEnv({ ...base, ADMIN_MFA_ENCRYPTION_KEY: 'g'.repeat(64) })).toThrow(
    /ADMIN_MFA_ENCRYPTION_KEY/,
  );
  expect(
    parseEnv({ ...base, ADMIN_MFA_ENCRYPTION_KEY: 'ab'.repeat(32) }).ADMIN_MFA_ENCRYPTION_KEY,
  ).toBe('ab'.repeat(32));
});

it('requires ADMIN_MFA_ENCRYPTION_KEY in production', () => {
  const production = {
    ...base,
    ...bedrock,
    NODE_ENV: 'production',
    S3_ENDPOINT: 'https://s3.nortly.dev',
    STORAGE_PUBLIC_URL: 'https://cdn.nortly.dev/nortly',
  };
  expect(() => parseEnv(production)).toThrow(/ADMIN_MFA_ENCRYPTION_KEY/);
  expect(() => parseEnv({ ...production, ADMIN_MFA_ENCRYPTION_KEY: 'f'.repeat(64) })).not.toThrow();
});

it('defaults to the heuristic analyzer in us-east-2', () => {
  const env = parseEnv(base);
  expect(env.RESUME_ANALYZER).toBe('heuristic');
  expect(env.BEDROCK_REGION).toBe('us-east-2');
  expect(env.RESUME_MODEL_ID).toBeUndefined();
  expect(env.RESUME_AI_TIMEOUT_MS).toBe(30000);
});

it('requires RESUME_MODEL_ID for the bedrock analyzer', () => {
  expect(() => parseEnv({ ...base, RESUME_ANALYZER: 'bedrock' })).toThrow(/RESUME_MODEL_ID/);
  expect(() => parseEnv({ ...base, ...bedrock })).not.toThrow();
});

it('allows the heuristic analyzer in production and still accepts bedrock', () => {
  const production = {
    ...base,
    NODE_ENV: 'production',
    S3_ENDPOINT: 'https://s3.nortly.dev',
    STORAGE_PUBLIC_URL: 'https://cdn.nortly.dev/nortly',
    ADMIN_MFA_ENCRYPTION_KEY: 'f'.repeat(64),
  };
  expect(() => parseEnv({ ...production, RESUME_ANALYZER: 'heuristic' })).not.toThrow();
  expect(() => parseEnv({ ...production, ...bedrock })).not.toThrow();
});

it('bounds the number of trusted proxy hops', () => {
  expect(parseEnv({ ...base, TRUSTED_PROXY_HOPS: '2' }).TRUSTED_PROXY_HOPS).toBe(2);
  expect(() => parseEnv({ ...base, TRUSTED_PROXY_HOPS: '0' })).toThrow(/TRUSTED_PROXY_HOPS/);
  expect(() => parseEnv({ ...base, TRUSTED_PROXY_HOPS: '5' })).toThrow(/TRUSTED_PROXY_HOPS/);
});

it.each([
  'global.anthropic.claude-haiku-5-5',
  'eu.anthropic.claude-haiku-5-5',
  'apac.anthropic.claude-haiku-5-5',
  'ca.anthropic.claude-haiku-5-5',
  'jp.anthropic.claude-haiku-5-5',
  'au.anthropic.claude-haiku-5-5',
  'us-gov.anthropic.claude-haiku-5-5',
  'bogus.model',
])('rejects the model id %s', (modelId) => {
  expect(() => parseEnv({ ...base, RESUME_ANALYZER: 'bedrock', RESUME_MODEL_ID: modelId })).toThrow(
    /RESUME_MODEL_ID/,
  );
});

it.each([
  'us.anthropic.claude-haiku-5-5',
  'us.amazon.nova-pro-v1:0',
  'amazon.nova-lite-v1:0',
  'mistral.mistral-large-3-675b-instruct',
  'openai.gpt-oss-120b-1:0',
  'qwen.qwen3-235b-a22b-2507-v1:0',
  'deepseek.v3.2',
  'meta.llama3-3-70b-instruct-v1:0',
])('accepts the model id %s', (modelId) => {
  expect(() =>
    parseEnv({ ...base, RESUME_ANALYZER: 'bedrock', RESUME_MODEL_ID: modelId }),
  ).not.toThrow();
});
