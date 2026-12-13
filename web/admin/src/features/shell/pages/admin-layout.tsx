import { Outlet } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import { adminEnv } from '@admin/shared/lib/env';
import { AdminNavigation } from '../components/admin-navigation';
import { AdminGuard } from '../components/admin-guard';
import { useAdminShell } from '../hooks/use-admin-shell';
const scenarios = ['normal', 'empty', 'error', 'conflict', 'forbidden', 'expired'];
export function AdminLayout() {
  const { t } = useTranslation('admin');
  const model = useAdminShell();
  return (
    <AdminGuard>
      <a href="#admin-content" className="sr-only focus:not-sr-only">
        {t('nav.skip')}
      </a>
      <div className="min-h-dvh lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh lg:block">
          <AdminNavigation
            close={() => {
              model.setMenuOpen(false);
            }}
          />
        </aside>
        <Dialog
          open={model.menuOpen}
          title={t('nav.label')}
          onClose={() => {
            model.setMenuOpen(false);
          }}
          className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto rounded-none"
        >
          <Button
            variant="ghost"
            onClick={() => {
              model.setMenuOpen(false);
            }}
          >
            <Icon name="close" />
            {t('nav.close')}
          </Button>
          <AdminNavigation
            close={() => {
              model.setMenuOpen(false);
            }}
          />
        </Dialog>
        <div className="min-w-0">
          {adminEnv.apiMock && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-teal-tint px-5 py-2.5 text-xs text-teal-deep">
              <span className="font-bold">{t('demo')}</span>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="preview-scenario">{t('preview.label')}</label>
                <select
                  id="preview-scenario"
                  value={model.scenario}
                  onChange={(event) => {
                    model.changeScenario(event.target.value);
                  }}
                  className="min-h-9 rounded-8 border-0 bg-surface px-2 text-xs"
                >
                  {scenarios.map((value) => (
                    <option key={value} value={value}>
                      {t(`preview.${value}`)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={model.reset}
                  className="min-h-9 cursor-pointer rounded-8 border-0 bg-transparent px-2 text-xs font-bold underline"
                >
                  {t('preview.reset')}
                </button>
              </div>
            </div>
          )}
          <div className="px-5 pt-4 lg:hidden">
            <Button
              variant="secondary"
              onClick={() => {
                model.setMenuOpen(true);
              }}
            >
              <Icon name="more" />
              {t('nav.open')}
            </Button>
          </div>
          <main id="admin-content" className="mx-auto w-full max-w-[1440px] p-5 md:p-8 xl:p-10">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminGuard>
  );
}
