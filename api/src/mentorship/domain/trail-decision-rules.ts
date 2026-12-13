import type { DecisionIssue } from './decision-rules';

export type TrailDecisionAction = 'approved' | 'adjust' | 'refused';

export interface TrailDecisionRequest {
  decision: TrailDecisionAction;
  message: string | null;
}

export const trailMessageLength = { min: 8, max: 1000 } as const;

export function trailDecisionIssues(request: TrailDecisionRequest): DecisionIssue[] {
  const required = request.decision !== 'approved';
  if (request.message === null) {
    return required
      ? [{ path: ['message'], message: 'A message is required to ask or refuse' }]
      : [];
  }
  const length = request.message.trim().length;
  if (length < trailMessageLength.min || length > trailMessageLength.max) {
    return [{ path: ['message'], message: 'The message must have between 8 and 1000 characters' }];
  }
  return [];
}
