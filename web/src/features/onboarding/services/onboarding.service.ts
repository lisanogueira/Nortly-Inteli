import { http } from '@/shared/lib/http';
import type {
  CompleteOnboardingInput,
  CompleteOnboardingResult,
  OnboardingCareer,
  RegisterInput,
  RegisterResult,
} from '../interfaces/onboarding.interface';
import {
  careersResponseSchema,
  completeOnboardingResultSchema,
  registerResultSchema,
} from '../schemas/onboarding.schema';

export const onboardingService = {
  async careers(): Promise<OnboardingCareer[]> {
    const { data } = await http.get<unknown>('/onboarding/careers');
    return careersResponseSchema.parse(data).careers;
  },
  async complete(input: CompleteOnboardingInput): Promise<CompleteOnboardingResult> {
    const { data } = await http.post<unknown>('/onboarding/complete', input);
    return completeOnboardingResultSchema.parse(data);
  },
  async register(input: RegisterInput): Promise<RegisterResult> {
    const { data } = await http.post<unknown>('/onboarding/register', input);
    return registerResultSchema.parse(data);
  },
};
