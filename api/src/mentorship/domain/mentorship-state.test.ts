import { mentorshipState } from './mentorship-state';

const rules = { reviewBusinessDays: 5, retryDays: 7 };
const noFallback = { linkedinUrl: null, jobTitle: '' };

it('reports none without a record', () => {
  expect(mentorshipState(null, noFallback, new Date('2026-10-21T12:00:00Z'), rules)).toEqual({
    status: 'none',
    linkedinUrl: null,
    jobTitle: null,
    bio: null,
    submittedAt: null,
    retryAvailableAt: null,
    reviewBusinessDays: 5,
    retryDays: 7,
    decisionReason: null,
  });
});

describe('refused applications', () => {
  const refused = {
    status: 'refused' as const,
    jobTitle: 'Analista',
    bio: 'Bio da Ana',
    submittedAt: new Date('2026-10-10T12:00:00Z'),
    decidedAt: new Date('2026-10-14T12:00:00Z'),
  };

  it('offers a retry date until the wait is over', () => {
    const state = mentorshipState(refused, noFallback, new Date('2026-10-21T11:59:00Z'), rules);
    expect(state.retryAvailableAt).toBe('2026-10-21T12:00:00.000Z');
  });

  it('shows the reason of the refusal', () => {
    const state = mentorshipState(
      refused,
      noFallback,
      new Date('2026-10-21T12:00:00Z'),
      rules,
      'Perfil sem experiência na área',
    );
    expect(state.decisionReason).toBe('Perfil sem experiência na área');
  });

  it('drops the retry date once the wait is over', () => {
    const state = mentorshipState(refused, noFallback, new Date('2026-10-21T12:00:00Z'), rules);
    expect(state.retryAvailableAt).toBeNull();
  });
});

it('falls back to the profile job title and linkedin handle', () => {
  const fallback = { linkedinUrl: 'linkedin.com/in/ana', jobTitle: 'Dev' };
  const state = mentorshipState(null, fallback, new Date('2026-10-21T12:00:00Z'), rules);
  expect(state).toMatchObject({ linkedinUrl: 'linkedin.com/in/ana', jobTitle: 'Dev' });
});

it('prefers the application job title', () => {
  const record = {
    status: 'pending' as const,
    jobTitle: 'Analista',
    bio: 'Bio da Ana',
    submittedAt: new Date('2026-10-20T12:00:00Z'),
    decidedAt: null,
  };
  const state = mentorshipState(
    record,
    { linkedinUrl: null, jobTitle: 'Dev' },
    new Date('2026-10-21T12:00:00Z'),
    rules,
  );
  expect(state).toMatchObject({
    status: 'pending',
    jobTitle: 'Analista',
    bio: null,
    submittedAt: '2026-10-20T12:00:00.000Z',
  });
});

it('hides the decision reason outside a refusal', () => {
  const record = {
    status: 'verified' as const,
    jobTitle: 'Analista',
    bio: 'Bio da Ana',
    submittedAt: new Date('2026-10-20T12:00:00Z'),
    decidedAt: new Date('2026-10-20T13:00:00Z'),
  };
  const state = mentorshipState(record, noFallback, new Date(), rules, 'Motivo antigo');
  expect(state.decisionReason).toBeNull();
});

it('exposes the bio only for a verified mentor', () => {
  const at = new Date('2026-10-21T12:00:00Z');
  const base = { jobTitle: 'Analista', bio: 'Ensino back-end.', submittedAt: at, decidedAt: at };
  const stateOf = (status: 'pending' | 'verified' | 'refused') =>
    mentorshipState({ ...base, status }, noFallback, at, rules).bio;
  expect(stateOf('verified')).toBe('Ensino back-end.');
  expect(stateOf('pending')).toBeNull();
  expect(stateOf('refused')).toBeNull();
  expect(mentorshipState(null, noFallback, at, rules).bio).toBeNull();
});
