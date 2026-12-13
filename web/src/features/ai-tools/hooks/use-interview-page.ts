import type { PlanTier } from '@/features/auth';
import type { ToolUsage } from '../interfaces/ai-tools.interface';
import { useAiUsage } from './use-ai-usage';
import { useInterviewFlow, type InterviewView } from './use-interview-flow';

export const interviewQuestionCount = 5;
export const interviewMaxMinutes = 10;
export const interviewAnswerSeconds = 90;

const preSessionKinds = new Set<InterviewView['kind']>([
  'intro',
  'preparation',
  'permission',
  'denied',
]);

export type InterviewPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'limit'; tier: PlanTier }
  | { status: 'ready'; usage: ToolUsage; tier: PlanTier; view: InterviewView };

export function useInterviewPage(): InterviewPageState {
  const usage = useAiUsage();
  const view = useInterviewFlow();
  const preSession = preSessionKinds.has(view.kind);

  if (usage.status === 'loading' && preSession) return { status: 'loading' };
  if (usage.status === 'error' && preSession) return { status: 'error', retry: usage.retry };
  const data = usage.status === 'success' ? usage.usage : null;
  if (data && preSession && data.interview.remaining === 0) {
    return { status: 'limit', tier: data.tier };
  }
  return {
    status: 'ready',
    usage: data?.interview ?? { used: 0, remaining: 0 },
    tier: data?.tier ?? 'free',
    view,
  };
}
