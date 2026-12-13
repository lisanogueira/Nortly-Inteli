export interface DecisionIssue {
  path: string[];
  message: string;
}

export interface ChecklistAnswers {
  linkedinMatches: boolean;
  roleConfirmed: boolean;
  motivationAdequate: boolean;
}

export interface DecisionRequest {
  decision: 'verified' | 'refused';
  reason: string | null;
  checklist: ChecklistAnswers | null;
}

export const decisionReasonLength = { min: 8, max: 500 } as const;

function reasonIssues(reason: string | null, required: boolean): DecisionIssue[] {
  if (reason === null) {
    return required ? [{ path: ['reason'], message: 'A reason is required to refuse' }] : [];
  }
  const length = reason.trim().length;
  if (length < decisionReasonLength.min || length > decisionReasonLength.max) {
    return [{ path: ['reason'], message: 'The reason must have between 8 and 500 characters' }];
  }
  return [];
}

function checklistIssues(checklist: ChecklistAnswers | null): DecisionIssue[] {
  const issues: DecisionIssue[] = [];
  if (checklist?.linkedinMatches !== true) {
    issues.push({ path: ['checklist', 'linkedinMatches'], message: 'LinkedIn must match' });
  }
  if (checklist?.roleConfirmed !== true) {
    issues.push({ path: ['checklist', 'roleConfirmed'], message: 'The role must be confirmed' });
  }
  return issues;
}

export function decisionIssues(request: DecisionRequest): DecisionIssue[] {
  if (request.decision === 'refused') return reasonIssues(request.reason, true);
  return [...checklistIssues(request.checklist), ...reasonIssues(request.reason, false)];
}
