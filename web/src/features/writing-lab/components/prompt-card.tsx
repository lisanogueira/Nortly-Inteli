import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { EssayPrompt } from '../interfaces/writing-lab.interface';

export interface PromptCardProps {
  prompt: EssayPrompt;
  loading: boolean;
  disabled: boolean;
  onStart: () => void;
}

export function PromptCard({ prompt, loading, disabled, onStart }: PromptCardProps) {
  const { t } = useTranslation('writingLab');
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
        }}
        className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left text-ink"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {prompt.kind === 'gerado' ? (
            <Chip tone="azul" className="self-start">
              {t('prompts.generated')}
            </Chip>
          ) : null}
          <span className="text-t4 font-extrabold md:text-t3">{prompt.title}</span>
          <span className="text-sm text-muted">{prompt.focus}</span>
        </span>
        <Icon
          name="chevronRight"
          size={22}
          className={cn('flex-none transition-transform', open ? '-rotate-90' : 'rotate-90')}
        />
      </button>
      {open ? (
        <>
          {prompt.text.split('\n\n').map((paragraph) => (
            <p key={paragraph} className="m-0 text-body text-ink-2">
              {paragraph}
            </p>
          ))}
          <div className="flex flex-col gap-1.5">
            <span className="text-lab font-bold">{t('prompts.tips')}</span>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-ink-2">
              {prompt.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
          <Button
            className="mt-2 w-full md:w-auto md:self-start"
            loading={loading}
            disabled={disabled}
            onClick={onStart}
          >
            {t('prompts.start')}
          </Button>
        </>
      ) : null}
    </Card>
  );
}
