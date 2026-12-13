import { useState } from 'react';
import { settingsService } from '../services/settings.service';
import type { Partner, PartnerValues } from '../interfaces/settings.interface';
import { useSettingsMutation } from './use-settings-mutation';

type PartnerRequest =
  | { kind: 'create'; values: PartnerValues }
  | { kind: 'toggle'; partner: Partner }
  | { kind: 'edit'; partner: Partner; values: PartnerValues };

export function usePartnerActions() {
  const [editing, setEditing] = useState<Partner | null>(null);
  const mutation = useSettingsMutation<PartnerRequest>({
    run: (request, key) => {
      if (request.kind === 'create') return settingsService.createPartner(request.values, key);
      if (request.kind === 'toggle')
        return settingsService.updatePartner(
          request.partner.id,
          { active: !request.partner.active, version: request.partner.version },
          key,
        );
      return settingsService.updatePartner(
        request.partner.id,
        { ...request.values, version: request.partner.version },
        key,
      );
    },
    onDone: () => {
      setEditing(null);
    },
  });
  return {
    editing,
    setEditing,
    pending: mutation.pending,
    failureKey: mutation.failureKey,
    create: (values: PartnerValues) => {
      mutation.mutate({ kind: 'create', values });
    },
    toggle: (partner: Partner) => {
      mutation.mutate({ kind: 'toggle', partner });
    },
    edit: (partner: Partner, values: PartnerValues) => {
      mutation.mutate({ kind: 'edit', partner, values });
    },
  };
}
