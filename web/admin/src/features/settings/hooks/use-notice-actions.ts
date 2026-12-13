import { useState } from 'react';
import { settingsService } from '../services/settings.service';
import type { Notice, NoticeValues } from '../interfaces/settings.interface';
import { useSettingsMutation } from './use-settings-mutation';

type NoticeRequest =
  | { kind: 'create'; values: NoticeValues }
  | { kind: 'edit'; notice: Notice; values: NoticeValues }
  | { kind: 'publish'; notice: Notice }
  | { kind: 'retire'; notice: Notice };

export function useNoticeActions() {
  const [editing, setEditing] = useState<Notice | null>(null);
  const [publishing, setPublishing] = useState<Notice | null>(null);
  const [retiring, setRetiring] = useState<Notice | null>(null);
  const mutation = useSettingsMutation<NoticeRequest>({
    run: (request, key) => {
      if (request.kind === 'create') return settingsService.createNotice(request.values, key);
      if (request.kind === 'edit')
        return settingsService.updateNotice(
          request.notice.id,
          { ...request.values, version: request.notice.version },
          key,
        );
      if (request.kind === 'publish')
        return settingsService.publishNotice(request.notice.id, request.notice.version, key);
      return settingsService.retireNotice(request.notice.id, request.notice.version, key);
    },
    onDone: () => {
      setEditing(null);
      setPublishing(null);
      setRetiring(null);
    },
  });
  return {
    editing,
    setEditing,
    publishing,
    setPublishing,
    retiring,
    setRetiring,
    pending: mutation.pending,
    failureKey: mutation.failureKey,
    create: (values: NoticeValues) => {
      mutation.mutate({ kind: 'create', values });
    },
    edit: (notice: Notice, values: NoticeValues) => {
      mutation.mutate({ kind: 'edit', notice, values });
    },
    publish: (notice: Notice) => {
      mutation.mutate({ kind: 'publish', notice });
    },
    retire: (notice: Notice) => {
      mutation.mutate({ kind: 'retire', notice });
    },
  };
}
