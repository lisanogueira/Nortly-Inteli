import { decisionIssues } from './decision-rules';

const checklist = { linkedinMatches: true, roleConfirmed: true, motivationAdequate: false };

it('approves with linkedin and role confirmed, motivation optional', () => {
  expect(decisionIssues({ decision: 'verified', reason: null, checklist })).toEqual([]);
});

it('lists every missing approval item', () => {
  const issues = decisionIssues({
    decision: 'verified',
    reason: 'curto',
    checklist: { ...checklist, linkedinMatches: false, roleConfirmed: false },
  });
  expect(issues.map((issue) => issue.path.join('.'))).toEqual([
    'checklist.linkedinMatches',
    'checklist.roleConfirmed',
    'reason',
  ]);
  expect(decisionIssues({ decision: 'verified', reason: null, checklist: null })).toHaveLength(2);
});

it('requires a reason between 8 and 500 characters to refuse', () => {
  expect(decisionIssues({ decision: 'refused', reason: null, checklist: null })).toHaveLength(1);
  expect(decisionIssues({ decision: 'refused', reason: '  curto  ', checklist })).toHaveLength(1);
  expect(
    decisionIssues({ decision: 'refused', reason: 'x'.repeat(501), checklist: null }),
  ).toHaveLength(1);
  expect(
    decisionIssues({ decision: 'refused', reason: 'Perfil não confere', checklist: null }),
  ).toEqual([]);
});
