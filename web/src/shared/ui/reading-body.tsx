import { readingBlocks, type CalloutKind } from '@/shared/lib/reading-blocks';
import { Icon } from './icon';
import type { IconName } from './icon-registry';
import { InlineParts, MathSpan } from './math-text';

const calloutStyle: Record<CalloutKind, { icon: IconName; className: string }> = {
  exemplo: { icon: 'edit', className: 'bg-azul-tint [&_svg]:text-azul-deep' },
  atencao: { icon: 'warning', className: 'bg-brasa-tint [&_svg]:text-brasa-deep' },
  dica: { icon: 'sparkle', className: 'bg-teal-tint [&_svg]:text-teal-deep' },
};

export function ReadingBody({ paragraphs }: { paragraphs: readonly string[] }) {
  const blocks = readingBlocks(paragraphs);
  return (
    <div className="flex flex-col gap-5 text-body text-ink-2">
      {blocks.map((block, index) => {
        const key = `${String(index)}-${block.kind}`;
        switch (block.kind) {
          case 'heading':
            return (
              <h2
                key={key}
                className="m-0 mt-3 font-display text-t3 font-extrabold text-ink first:mt-0"
              >
                {block.text}
              </h2>
            );
          case 'formula':
            return (
              <div
                key={key}
                className="overflow-x-auto rounded-20 border-2 border-solid border-sunken bg-bg px-3 py-4 text-center text-[1em] text-ink sm:px-5 sm:text-[1.15em]"
              >
                <MathSpan tex={block.tex} display />
              </div>
            );
          case 'list':
            return (
              <ul
                key={key}
                className="m-0 flex list-disc flex-col gap-2 pl-6 marker:text-teal-deep"
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${String(itemIndex)}`}>
                    <InlineParts parts={item} />
                  </li>
                ))}
              </ul>
            );
          case 'callout': {
            const style = calloutStyle[block.callout];
            return (
              <div
                key={key}
                className={`flex flex-row items-start gap-3 rounded-20 px-5 py-4 text-ink ${style.className}`}
              >
                <Icon name={style.icon} size={20} className="mt-1 flex-none" />
                <p className="m-0">
                  <strong className="font-bold">{block.label}. </strong>
                  <InlineParts parts={block.parts} />
                </p>
              </div>
            );
          }
          case 'paragraph':
            return (
              <p key={key} className="m-0">
                <InlineParts parts={block.parts} />
              </p>
            );
        }
      })}
    </div>
  );
}
