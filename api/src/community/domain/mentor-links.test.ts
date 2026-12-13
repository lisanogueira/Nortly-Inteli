import { mentorLinks } from './mentor-links';

const connections = { linkedin: 'linkedin.com/in/carla-menezes', github: '@carla-menezes' };
const allOn = { showLinkedin: true, showGithub: true };

it('returns both links when connected and shown', () => {
  expect(mentorLinks(connections, allOn)).toEqual([
    { kind: 'linkedin', handle: 'carla-menezes' },
    { kind: 'github', handle: '@carla-menezes' },
  ]);
});

it('drops a link whose flag is off', () => {
  expect(mentorLinks(connections, { showLinkedin: true, showGithub: false })).toEqual([
    { kind: 'linkedin', handle: 'carla-menezes' },
  ]);
});

it('normalizes a full linkedin address', () => {
  const full = { linkedin: 'https://www.linkedin.com/in/carla-menezes/', github: null };
  expect(mentorLinks(full, allOn)).toEqual([{ kind: 'linkedin', handle: 'carla-menezes' }]);
});

it('skips missing connections', () => {
  expect(mentorLinks({ linkedin: null, github: null }, allOn)).toEqual([]);
});
