export interface SeedGuardInput {
  nodeEnv: string | undefined;
  databaseUrl: string;
  allowRemote?: boolean;
}

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);

export function assertSeedAllowed(input: SeedGuardInput): void {
  if (input.nodeEnv === 'production') {
    throw new Error('Refusing to seed: NODE_ENV is production');
  }
  if (input.allowRemote === true) return;
  const { hostname } = new URL(input.databaseUrl);
  if (!localHosts.has(hostname)) {
    throw new Error(`Refusing to seed a remote database (${hostname}); set SEED_ALLOW_REMOTE=true`);
  }
}
