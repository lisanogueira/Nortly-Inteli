import type { OnboardingAnswers } from '../src/onboarding/domain/onboarding-answers';
import { OnboardingWriter } from '../src/onboarding/onboarding-writer';
import { FakeOnboardingProfileRepository } from './fakes/onboarding-profile-repository';
import { FakeUserRepository } from './fakes/user-repository';
import { trailKit } from './trail-setup';

export const answers: OnboardingAnswers = {
  nickname: 'Bia',
  phone: '+5511912345678',
  level: 'courses',
  startingPoint: 'studying',
  knowsGoal: true,
  careerId: 'eixo-prova',
  reminderTime: '19:30',
  discoveryAnswers: [],
};

export function onboardingKit() {
  const kit = trailKit();
  const users = new FakeUserRepository([
    {
      id: 'u1',
      name: 'Ana',
      email: 'ana@nortly.dev',
      phone: null,
      passwordHash: null,
      provider: 'email',
      role: 'user',
      onboardingCompletedAt: null,
    },
  ]);
  const profiles = new FakeOnboardingProfileRepository();
  const writer = new OnboardingWriter(users, kit.content, profiles, kit.trails);
  return { ...kit, users, profiles, writer };
}
