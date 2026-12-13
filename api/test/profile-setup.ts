import { Avatars } from '../src/profile/avatars';
import { Profiles } from '../src/profile/profiles';
import { PublicProfiles } from '../src/profile/public-profiles';
import { FakeConnectionProvider } from '../src/profile/services/fake-connection-provider';
import { FakeObjectStorage } from './fakes/object-storage';
import { FakeProfileRepository } from './fakes/profile-repository';
import { FakePublicIdentityRepository } from './fakes/public-identity-repository';

export function profileKit(
  env: { NODE_ENV: 'development' | 'test' | 'production' } = { NODE_ENV: 'test' },
) {
  const profiles = new FakeProfileRepository();
  const identities = new FakePublicIdentityRepository();
  const provider = new FakeConnectionProvider(env);
  const objectStorage = new FakeObjectStorage();
  const logger = { warn: () => undefined };
  const avatars = new Avatars(profiles, objectStorage, logger);
  return {
    profileRepository: profiles,
    identityRepository: identities,
    provider,
    objectStorage,
    avatars,
    profiles: new Profiles(profiles, provider),
    publicProfiles: new PublicProfiles(identities, avatars),
  };
}
