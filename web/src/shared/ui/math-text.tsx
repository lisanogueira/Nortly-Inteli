import katex from 'katex';
import { cn } from '@/shared/lib/cn';
import { inlineParts, type InlinePart } from '@/shared/lib/reading-blocks';

function renderTex(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { throwOnError: false, displayMode, output: 'htmlAndMathml' });
}

export function MathSpan({ tex, display = false }: { tex: string; display?: boolean }) {
  return (
    <span
      className={cn(display ? 'block' : 'inline-block whitespace-nowrap')}
      dangerouslySetInnerHTML={{ __html: renderTex(tex, display) }}
    />
  );
}

export function InlineParts({ parts }: { parts: InlinePart[] }) {
  return (
    <>
      {parts.map((part, index) => {
        const key = `${String(index)}-${part.value}`;
        if (part.kind === 'math') return <MathSpan key={key} tex={part.value} />;
        if (part.kind === 'strong') {
          return (
            <strong key={key} className="font-bold text-ink">
              {part.value}
            </strong>
          );
        }
        return <span key={key}>{part.value}</span>;
      })}
    </>
  );
}

export function MathText({ text }: { text: string }) {
  return <InlineParts parts={inlineParts(text)} />;
}
