import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { EssayPrompt } from '../interfaces/writing-lab.interface';

export interface PromptCardProps {
  prompt: EssayPrompt;
  loading: boolean;
  disabled: boolean;
  onStart: () => void;
}

export function PromptCard({ prompt, loading, disabled, onStart }: PromptCardProps) {
  const { t } = useTranslation('writingLab');
  return (
    <Card padding="lg">
      <div className="flex flex-wrap gap-2">
        <Chip tone={prompt.kind === 'gerado' ? 'azul' : 'neutral'}>
          {t(prompt.kind === 'gerado' ? 'prompts.generated' : 'prompts.authored')}
        </Chip>
        <Chip tone="violet" className="max-w-full whitespace-normal">
          {prompt.focus}
        </Chip>
      </div>
      <h3 className="text-t3 font-extrabold">{prompt.title}</h3>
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
      <Button className="mt-2 self-start" loading={loading} disabled={disabled} onClick={onStart}>
        {t('prompts.start')}
      </Button>
    </Card>
  );
}
