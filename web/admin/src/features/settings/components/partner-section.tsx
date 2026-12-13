import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Toggle } from '@/shared/ui/toggle';
import { formatNumber } from '@/shared/lib/format';
import { usePartnerActions } from '../hooks/use-partner-actions';
import type { Partner } from '../interfaces/settings.interface';
import { FailureAlert } from './failure-alert';
import { PartnerForm } from './partner-form';

export function PartnerSection({ partners }: { partners: Partner[] }) {
  const { t } = useTranslation('adminSettings');
  const model = usePartnerActions();
  return (
    <section className="flex flex-col gap-4 rounded-28 bg-surface p-7">
      <h2 className="text-t3 font-bold">{t('partners')}</h2>
      <p className="text-sm text-muted">{t('partnerLead')}</p>
      <FailureAlert failureKey={model.failureKey} />
      {partners.length === 0 ? <p className="text-muted">{t('noPartners')}</p> : null}
      {partners.map((partner) => (
        <div key={partner.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <strong className="break-words">{partner.name}</strong>
            <p className="text-sm break-words text-muted">{partner.url}</p>
            <p className="text-sm text-muted">
              {t('materials', {
                count: partner.materials,
                formatted: formatNumber(partner.materials),
              })}
            </p>
          </div>
          <div className="flex flex-none items-center gap-3">
            <Button
              variant="ghost"
              disabled={model.pending}
              onClick={() => {
                model.setEditing(partner);
              }}
            >
              {t('edit')}
            </Button>
            <Toggle
              checked={partner.active}
              label={partner.name}
              disabled={model.pending}
              onChange={() => {
                model.toggle(partner);
              }}
            />
          </div>
        </div>
      ))}
      <PartnerForm submitLabel={t('add')} pending={model.pending} onSubmit={model.create} />
      <Dialog
        open={model.editing !== null}
        title={t('editPartner')}
        onClose={() => {
          model.setEditing(null);
        }}
      >
        {model.editing ? (
          <PartnerForm
            key={model.editing.id}
            initial={{ name: model.editing.name, url: model.editing.url }}
            submitLabel={t('save')}
            pending={model.pending}
            onSubmit={(values) => {
              if (model.editing) model.edit(model.editing, values);
            }}
          />
        ) : null}
      </Dialog>
    </section>
  );
}
