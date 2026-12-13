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
      <Chip tone="violet" className="self-start">
        {prompt.focus}
      </Chip>
      <h3 className="text-t3 font-extrabold">{prompt.title}</h3>
      <p className="text-body text-ink-2">{prompt.text}</p>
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
