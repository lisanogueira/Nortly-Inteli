import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../../auth';
import { NotFoundError, UnauthorizedError, ValidationError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { parseConnectionKind } from '../domain/connection-kind';
import { connectBodySchema } from '../dtos/profile.dto';
import type { ProfileConnections } from '../interfaces/profile.repository';
import { Profiles } from '../profiles';

@Injectable()
export class ConnectProviderUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(Profiles) private readonly profiles: Profiles,
  ) {}

  async execute(userId: string, provider: string, body: unknown): Promise<ProfileConnections> {
    const kind = parseConnectionKind(provider);
    if (!kind) throw new NotFoundError('Unknown provider');
    const handle = kind === 'github' ? this.parseHandle(body) : undefined;
    return this.database.transaction(async (tx) => {
      const user = await this.users.findById(tx, userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      return this.profiles.connect(tx, { id: user.id, name: user.name }, kind, handle);
    });
  }

  private parseHandle(body: unknown): string {
    const parsed = connectBodySchema.safeParse(body);
    if (!parsed.success) throw new ValidationError(parsed.error.issues);
    return parsed.data.handle;
  }
}
