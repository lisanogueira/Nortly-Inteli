import type {
  OnboardingProfileRecord,
  OnboardingProfileRepository,
} from '../../src/onboarding/interfaces/onboarding-profile.repository';

export class FakeOnboardingProfileRepository implements OnboardingProfileRepository {
  readonly profiles: OnboardingProfileRecord[] = [];

  create(_tx: unknown, profile: OnboardingProfileRecord): Promise<void> {
    this.profiles.push({ ...profile });
    return Promise.resolve();
  }
}
