export type ConnectionKind = 'linkedin' | 'github';

export interface ConnectionProvider {
  availableFor(kind: ConnectionKind): boolean;
  connect(
    kind: ConnectionKind,
    user: { id: string; name: string },
    handle?: string,
  ): Promise<string>;
}

export const CONNECTION_PROVIDER = Symbol('CONNECTION_PROVIDER');
