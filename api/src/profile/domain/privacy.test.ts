import { defaultPrivacy, definedPrivacy, publicIdentity } from './privacy';

const facts = {
  id: 'b',
  name: 'Bia',
  careerId: 'eixo-perfil',
  avatarKey: 'avatars/b/1.jpg',
  privacy: defaultPrivacy,
};
const urlOf = (key: string): string => `http://s/${key}`;
const hiddenPrivacy = { ...defaultPrivacy, showAvatar: false, showCareer: false };

it('shows everything on a public profile', () => {
  expect(publicIdentity(facts, 'a', urlOf)).toEqual({
    id: 'b',
    name: 'Bia',
    careerId: 'eixo-perfil',
    avatarUrl: 'http://s/avatars/b/1.jpg',
    profileVisible: true,
  });
});

it('keeps the name but hides career and profile from others', () => {
  expect(publicIdentity({ ...facts, privacy: hiddenPrivacy }, 'a', urlOf)).toMatchObject({
    name: 'Bia',
    careerId: null,
    avatarUrl: null,
    profileVisible: false,
  });
});

it('always shows the owner their own data', () => {
  expect(publicIdentity({ ...facts, privacy: hiddenPrivacy }, 'b', urlOf)).toMatchObject({
    name: 'Bia',
    careerId: 'eixo-perfil',
    avatarUrl: 'http://s/avatars/b/1.jpg',
    profileVisible: true,
  });
});

it('has no url without a photo', () => {
  expect(publicIdentity({ ...facts, avatarKey: null }, 'a', urlOf).avatarUrl).toBeNull();
});

it('drops undefined flags from a patch', () => {
  expect(definedPrivacy({ showAvatar: false, showCareer: undefined })).toEqual({
    showAvatar: false,
  });
});
