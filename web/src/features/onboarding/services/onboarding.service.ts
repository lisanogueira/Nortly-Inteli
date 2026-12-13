import { http } from '@/shared/lib/http';
import type {
  CareerSuggestion,
  CompleteOnboardingInput,
  CompleteOnboardingResult,
  DiscoveryAnswer,
  DiscoveryQuestion,
  OnboardingCareer,
  RegisterInput,
  RegisterResult,
} from '../interfaces/onboarding.interface';
import {
  careersResponseSchema,
  completeOnboardingResultSchema,
  discoveryQuestionsResponseSchema,
  discoveryResponseSchema,
  registerResultSchema,
} from '../schemas/onboarding.schema';

export const onboardingService = {
  async careers(): Promise<OnboardingCareer[]> {
    const { data } = await http.get<unknown>('/onboarding/careers');
    return careersResponseSchema.parse(data).careers;
  },
  async discoveryQuestions(): Promise<DiscoveryQuestion[]> {
    const { data } = await http.get<unknown>('/onboarding/discovery');
    return discoveryQuestionsResponseSchema.parse(data).questions;
  },
  async suggest(answers: DiscoveryAnswer[]): Promise<CareerSuggestion[]> {
    const { data } = await http.post<unknown>('/onboarding/discovery', { answers });
    return discoveryResponseSchema.parse(data).suggestions;
  },
  async notifyWhenOpen(careerId: string): Promise<void> {
    await http.post(`/onboarding/careers/${careerId}/waitlist`);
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
