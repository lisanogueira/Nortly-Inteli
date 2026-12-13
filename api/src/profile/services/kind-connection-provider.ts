import type { ConnectionKind, ConnectionProvider } from '../interfaces/connection-provider';

export class KindConnectionProvider implements ConnectionProvider {
  constructor(private readonly byKind: Record<ConnectionKind, ConnectionProvider>) {}

  availableFor(kind: ConnectionKind): boolean {
    return this.byKind[kind].availableFor(kind);
  }

  connect(
    kind: ConnectionKind,
    user: { id: string; name: string },
    handle?: string,
  ): Promise<string> {
    return this.byKind[kind].connect(kind, user, handle);
  }
}
