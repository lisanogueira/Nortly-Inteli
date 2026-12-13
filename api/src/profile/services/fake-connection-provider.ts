import { Inject, Injectable } from '@nestjs/common';
import { ENV, type Env } from '../../config/env';
import type { ConnectionKind, ConnectionProvider } from '../interfaces/connection-provider';

function slugOf(name: string): string {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase().replace(/\s+/g, '-');
}

@Injectable()
export class FakeConnectionProvider implements ConnectionProvider {
  private readonly available: boolean;

  constructor(@Inject(ENV) env: Pick<Env, 'NODE_ENV'>) {
    this.available = env.NODE_ENV !== 'production';
  }

  availableFor(): boolean {
    return this.available;
  }

  connect(
    kind: ConnectionKind,
    user: { id: string; name: string },
    handle?: string,
  ): Promise<string> {
    const slug = slugOf(user.name);
    if (kind === 'linkedin') return Promise.resolve(`linkedin.com/in/${slug}`);
    return Promise.resolve(`@${handle ?? slug}`);
  }
}
