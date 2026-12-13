import type { CaseStatusView, CaseTargetView } from './case-views';

export type CaseAction = 'ignore' | 'remove' | 'suspend';

export interface CaseActionFacts {
  status: CaseStatusView;
  targetType: CaseTargetView;
  authorId: string | null;
}

export function allowedCaseActions(facts: CaseActionFacts, available: boolean): CaseAction[] {
  if (facts.status === 'resolved') return [];
  const actions: CaseAction[] = ['ignore'];
  if (!available) return actions;
  if (facts.targetType !== 'member') actions.push('remove');
  if (facts.targetType !== 'recommendation' && facts.authorId !== null) actions.push('suspend');
  return actions;
}
