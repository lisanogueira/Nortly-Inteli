import { productRules } from '../../config/product-rules';

export interface AvatarImage {
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  bytes: Buffer;
  extension: 'jpg' | 'png' | 'webp';
}

type AvatarKind = 'jpeg' | 'png' | 'webp';

const dataUrlPrefix = /^data:image\/(jpeg|png|webp);base64,/;
const base64Body = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

const formats: Record<AvatarKind, Pick<AvatarImage, 'contentType' | 'extension'>> = {
  jpeg: { contentType: 'image/jpeg', extension: 'jpg' },
  png: { contentType: 'image/png', extension: 'png' },
  webp: { contentType: 'image/webp', extension: 'webp' },
};

function startsWith(bytes: Buffer, signature: readonly number[], offset = 0): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

function matchesKind(kind: AvatarKind, bytes: Buffer): boolean {
  if (kind === 'jpeg') return startsWith(bytes, [0xff, 0xd8, 0xff]);
  if (kind === 'png') return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
  return (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  );
}

function kindOf(value: string): AvatarKind | null {
  const kind = dataUrlPrefix.exec(value)?.[1];
  if (kind === 'jpeg' || kind === 'png' || kind === 'webp') return kind;
  return null;
}

export function parseAvatarDataUrl(value: string): AvatarImage | null {
  if (value.length > productRules.avatarMaxDataUrlLength) return null;
  const kind = kindOf(value);
  if (!kind) return null;
  const encoded = value.slice(value.indexOf(',') + 1);
  if (encoded.length === 0 || !base64Body.test(encoded)) return null;
  const bytes = Buffer.from(encoded, 'base64');
  if (!matchesKind(kind, bytes)) return null;
  return { ...formats[kind], bytes };
}
