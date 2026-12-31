import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { TextField } from '@/shared/ui/text-field';
import type { ConnectionsController } from '../hooks/use-connections';
import type { GithubConnectFormValues } from '../interfaces/profile.interface';
import { githubConnectFormSchema } from '../schemas/profile.schema';

export interface GithubConnectFormProps {
  controller: ConnectionsController;
  loading: boolean;
}

export function GithubConnectForm({ controller, loading }: GithubConnectFormProps) {
  const { t } = useTranslation('profile');
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<GithubConnectFormValues>({
    resolver: zodResolver(githubConnectFormSchema),
    defaultValues: { handle: '' },
  });
  const error = errors.handle ? t('connections.github.invalid') : controller.githubError;
  return (
    <form
      noValidate
      className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-start"
      onSubmit={(event) => {
        void handleSubmit((values) => {
          controller.connectGithub({ handle: values.handle });
        })(event);
      }}
    >
      <TextField
        className="min-w-0 sm:flex-1"
        label={t('connections.github.label')}
        placeholder={t('connections.github.placeholder')}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={error ?? undefined}
        {...register('handle')}
      />
      <Button type="submit" size="sm" variant="secondary" loading={loading} className="sm:mt-7">
        {t('connections.connect')}
      </Button>
    </form>
  );
}
