export type InlinePart =
  | { kind: 'text'; value: string }
  | { kind: 'strong'; value: string }
  | { kind: 'math'; value: string };

export type CalloutKind = 'exemplo' | 'atencao' | 'dica';

export type ReadingBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; parts: InlinePart[] }
  | { kind: 'formula'; tex: string }
  | { kind: 'list'; items: InlinePart[][] }
  | { kind: 'callout'; callout: CalloutKind; label: string; parts: InlinePart[] };

const calloutPrefixes: { prefix: string; callout: CalloutKind }[] = [
  { prefix: 'Exemplo:', callout: 'exemplo' },
  { prefix: 'Atenção:', callout: 'atencao' },
  { prefix: 'Dica:', callout: 'dica' },
];

function delimiters(text: string): number[] {
  const found: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === '$' && text[index - 1] !== 'R' && text[index - 1] !== '\\')
      found.push(index);
  }
  return found;
}

const currencySpace = /R\$ /g;

function textParts(raw: string): InlinePart[] {
  const text = raw.replace(currencySpace, 'R$\u00a0');
  const pieces = text.split('**');
  if (pieces.length % 2 === 0) return [{ kind: 'text', value: text }];
  return pieces
    .map((value, index): InlinePart =>
      index % 2 === 1 ? { kind: 'strong', value } : { kind: 'text', value },
    )
    .filter((part) => part.value.length > 0);
}

export function inlineParts(text: string): InlinePart[] {
  const marks = delimiters(text);
  if (marks.length < 2 || marks.length % 2 === 1) return textParts(text);
  const parts: InlinePart[] = [];
  let cursor = 0;
  for (let pair = 0; pair < marks.length; pair += 2) {
    const open = marks[pair] ?? 0;
    const close = marks[pair + 1] ?? 0;
    if (open > cursor) parts.push(...textParts(text.slice(cursor, open)));
    parts.push({ kind: 'math', value: text.slice(open + 1, close) });
    cursor = close + 1;
  }
  if (cursor < text.length) parts.push(...textParts(text.slice(cursor)));
  return parts;
}

function capitalized(parts: InlinePart[]): InlinePart[] {
  const [first, ...rest] = parts;
  if (first?.kind !== 'text') return parts;
  return [{ ...first, value: first.value.charAt(0).toUpperCase() + first.value.slice(1) }, ...rest];
}

export function readingBlock(raw: string): ReadingBlock {
  const text = raw.trim();
  if (text.startsWith('## ')) return { kind: 'heading', text: text.slice(3).trim() };
  if (text.startsWith('$$') && text.endsWith('$$') && text.length > 4) {
    return { kind: 'formula', tex: text.slice(2, -2).trim() };
  }
  const lines = text.split('\n').map((line) => line.trim());
  if (lines.every((line) => line.startsWith('- '))) {
    return { kind: 'list', items: lines.map((line) => inlineParts(line.slice(2))) };
  }
  const match = calloutPrefixes.find((candidate) => text.startsWith(candidate.prefix));
  if (match) {
    return {
      kind: 'callout',
      callout: match.callout,
      label: match.prefix.slice(0, -1),
      parts: capitalized(inlineParts(text.slice(match.prefix.length).trim())),
    };
  }
  return { kind: 'paragraph', parts: inlineParts(text) };
}

export function readingBlocks(paragraphs: readonly string[]): ReadingBlock[] {
  return paragraphs.map(readingBlock);
}
