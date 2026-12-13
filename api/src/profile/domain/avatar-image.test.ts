import { jpegDataUrl, pngDataUrl, webpDataUrl } from '../../../test/avatar';
import { parseAvatarDataUrl } from './avatar-image';

it('parses a valid jpeg data url', () => {
  const image = parseAvatarDataUrl(jpegDataUrl());
  expect(image).toMatchObject({ contentType: 'image/jpeg', extension: 'jpg' });
  expect(image?.bytes.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff]));
});

it('parses png and webp', () => {
  expect(parseAvatarDataUrl(pngDataUrl())).toMatchObject({
    contentType: 'image/png',
    extension: 'png',
  });
  expect(parseAvatarDataUrl(webpDataUrl())).toMatchObject({
    contentType: 'image/webp',
    extension: 'webp',
  });
});

it('refuses other image types', () => {
  expect(parseAvatarDataUrl('data:image/gif;base64,R0lGODlh')).toBeNull();
  expect(parseAvatarDataUrl('image/jpeg;base64,/9j/')).toBeNull();
});

it('refuses bytes that do not match the declared type', () => {
  expect(parseAvatarDataUrl(pngDataUrl('jpeg'))).toBeNull();
  const riffWithoutWebp = Buffer.from('RIFF....WAVE').toString('base64');
  expect(parseAvatarDataUrl(`data:image/webp;base64,${riffWithoutWebp}`)).toBeNull();
});

it('refuses invalid base64 and empty bodies', () => {
  expect(parseAvatarDataUrl('data:image/jpeg;base64,')).toBeNull();
  expect(parseAvatarDataUrl('data:image/jpeg;base64,/9j/!!!!')).toBeNull();
  expect(parseAvatarDataUrl('data:image/jpeg;base64,/9j')).toBeNull();
});

it('refuses data urls above the size limit', () => {
  const huge = `data:image/jpeg;base64,${'A'.repeat(600_001 - 'data:image/jpeg;base64,'.length)}`;
  expect(huge).toHaveLength(600_001);
  expect(parseAvatarDataUrl(huge)).toBeNull();
});
