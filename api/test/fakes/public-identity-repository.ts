import type {
  IdentityFacts,
  PublicIdentityRepository,
} from '../../src/profile/interfaces/public-identity.repository';

export class FakePublicIdentityRepository implements PublicIdentityRepository {
  readonly people = new Map<string, IdentityFacts>();

  facts(_tx: unknown, userIds: readonly string[]): Promise<IdentityFacts[]> {
    return Promise.resolve(
      userIds.flatMap((id) => {
        const fact = this.people.get(id);
        return fact ? [fact] : [];
      }),
    );
  }
}
