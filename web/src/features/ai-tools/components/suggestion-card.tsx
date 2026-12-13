import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { useToast } from '@/shared/ui/toast-context';
import type {
  AiSuggestion,
  ResumeSuggestion,
  SuggestionPriority,
} from '../interfaces/ai-tools.interface';

const priorityTone = {
  high: 'erro',
  medium: 'brasa',
  low: 'neutral',
} as const satisfies Record<SuggestionPriority, 'erro' | 'brasa' | 'neutral'>;

export interface SuggestionCardProps {
  suggestion: AiSuggestion | ResumeSuggestion;
  tone?: 'default' | 'sunken';
}

interface RewriteBlockProps {
  rewrite: string;
}

function RewriteBlock({ rewrite }: RewriteBlockProps) {
  const { t } = useTranslation('aiTools');
  const toast = useToast();
  function copy() {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
    if (!clipboard) {
      toast.error(t('resume.result.copyFailed'));
      return;
    }
    clipboard.writeText(rewrite).then(
      () => {
        toast.success(t('resume.result.copied'));
      },
      () => {
        toast.error(t('resume.result.copyFailed'));
      },
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-20 bg-teal-tint px-4 py-3">
      <span className="text-sm font-bold text-teal-deep">{t('resume.result.rewriteLabel')}</span>
      <p className="text-lead [overflow-wrap:anywhere] text-ink">{rewrite}</p>
      <Button variant="secondary" size="sm" className="self-start" onClick={copy}>
        {t('resume.result.copy')}
      </Button>
    </div>
  );
}

export function SuggestionCard({ suggestion, tone = 'default' }: SuggestionCardProps) {
  const { t } = useTranslation('aiTools');
  const quote = 'quote' in suggestion ? suggestion.quote : null;
  const rewrite = 'rewrite' in suggestion ? suggestion.rewrite : null;
  return (
    <Card tone={tone} className="gap-2">
      <Chip tone={priorityTone[suggestion.priority]} className="self-start">
        {t(`priority.${suggestion.priority}`)}
      </Chip>
      <h3 className="text-t3 font-extrabold">{suggestion.title}</h3>
      <p className="text-lead text-ink-2">{suggestion.body}</p>
      {quote ? (
        <div className="flex flex-col gap-1 rounded-20 bg-sunken px-4 py-3">
          <span className="text-sm font-bold text-ink-2">{t('resume.result.quoteLabel')}</span>
          <p className="text-lead [overflow-wrap:anywhere] text-ink">{quote}</p>
        </div>
      ) : null}
      {rewrite ? <RewriteBlock rewrite={rewrite} /> : null}
    </Card>
  );
}

export interface SuggestionListProps {
  suggestions: readonly (AiSuggestion | ResumeSuggestion)[];
  tone?: 'default' | 'sunken';
  className?: string;
}

export function SuggestionList({ suggestions, tone, className }: SuggestionListProps) {
  return (
    <div className={className}>
      {suggestions.map((suggestion) => (
        <SuggestionCard key={suggestion.id} suggestion={suggestion} tone={tone ?? 'default'} />
      ))}
    </div>
  );
}
