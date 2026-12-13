import {
  personView,
  type PersonViewFacts,
  type PersonViewIdentity,
  type PersonViewPrivacy,
} from './person-view';

const identity: PersonViewIdentity = {
  id: 'bia',
  name: 'Bia',
  careerId: 'eixo-prova',
  avatarUrl: 'https://cdn.test/bia.jpg',
};

const everything: PersonViewPrivacy = {
  showJobTitle: true,
  showLevelStreak: true,
  showStickers: true,
  showLinkedin: true,
  showGithub: true,
};

const facts: PersonViewFacts = {
  jobTitle: 'Analista',
  connections: { linkedin: 'linkedin.com/in/bia', github: '@bia' },
  level: 3,
  streakDays: 5,
  stickers: [{ id: 'welcome', unlockedAt: new Date('2026-10-20T12:00:00Z') }],
};

it('shows every field when every flag is on', () => {
  expect(personView(identity, everything, facts)).toEqual({
    id: 'bia',
    name: 'Bia',
    avatarUrl: 'https://cdn.test/bia.jpg',
    careerId: 'eixo-prova',
    title: 'Analista',
    level: 3,
    streakDays: 5,
    stickers: [{ id: 'welcome', unlockedAt: '2026-10-20T12:00:00.000Z' }],
    links: [
      { kind: 'linkedin', handle: 'bia' },
      { kind: 'github', handle: '@bia' },
    ],
  });
});

it('hides each field behind its flag', () => {
  expect(personView(identity, { ...everything, showJobTitle: false }, facts).title).toBeNull();
  const noLevel = personView(identity, { ...everything, showLevelStreak: false }, facts);
  expect(noLevel).toMatchObject({ level: null, streakDays: null });
  expect(personView(identity, { ...everything, showStickers: false }, facts).stickers).toEqual([]);
  expect(personView(identity, { ...everything, showLinkedin: false }, facts).links).toEqual([
    { kind: 'github', handle: '@bia' },
  ]);
  expect(personView(identity, { ...everything, showGithub: false }, facts).links).toEqual([
    { kind: 'linkedin', handle: 'bia' },
  ]);
  const none = personView(
    identity,
    { ...everything, showLinkedin: false, showGithub: false },
    facts,
  );
  expect(none.links).toEqual([]);
});

it('turns an empty job title into null', () => {
  expect(personView(identity, everything, { ...facts, jobTitle: '  ' }).title).toBeNull();
});

it('takes careerId and avatarUrl from the public identity', () => {
  const hidden = { ...identity, careerId: null, avatarUrl: null };
  expect(personView(hidden, everything, facts)).toMatchObject({
    careerId: null,
    avatarUrl: null,
  });
});
