import { cn } from '@/shared/lib/cn';

export interface ScoreBlockProps {
  tone: 'teal' | 'azul';
  kicker: string;
  score: number;
  caption: string;
  title?: string;
  body?: string;
  note?: string;
  className?: string;
}

export function ScoreBlock({
  tone,
  kicker,
  score,
  caption,
  title,
  body,
  note,
  className,
}: ScoreBlockProps) {
  const resume = tone === 'teal';
  return (
    <section
      className={cn(
        'relative box-border flex flex-none flex-col gap-1.5 overflow-hidden rounded-28 text-ink',
        resume ? 'min-h-[420px] bg-teal px-9 py-10' : 'bg-azul p-9',
        className,
      )}
    >
      {resume ? (
        <span
          aria-hidden="true"
          className="absolute -right-10 -bottom-10 size-40 rounded-full bg-violet"
        />
      ) : null}
      <span className="relative text-kick font-bold">{kicker}</span>
      <div className="relative flex items-baseline gap-2.5">
        <span
          className={cn(
            'font-display font-extrabold tracking-[-0.03em] tabular-nums',
            resume ? 'text-[132px] leading-[132px]' : 'text-[112px] leading-[112px]',
          )}
        >
          {score}
        </span>
        <span className={cn('font-display font-extrabold', resume ? 'text-[26px]' : 'text-[24px]')}>
          {caption}
        </span>
      </div>
      {title ? <h2 className="relative text-t2 font-extrabold">{title}</h2> : null}
      {body ? <p className="relative text-lead">{body}</p> : null}
      {note ? <p className="relative text-lab font-bold">{note}</p> : null}
    </section>
  );
}
