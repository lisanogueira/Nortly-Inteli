import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Avatar } from '@/shared/ui/avatar';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { Spinner } from '@/shared/ui/spinner';
import { avatarAccept, type AvatarController } from '../hooks/use-avatar-upload';
import type { StickerShelf } from '../interfaces/profile.interface';
import { StickerStrip } from './sticker-strip';

export interface ProfileIdentityCardProps {
  name: string;
  avatarUrl: string | null;
  avatar: AvatarController;
  careerName: string;
  visibleCount: number;
  stickers: StickerShelf | null;
}

export function ProfileIdentityCard({
  name,
  avatarUrl,
  avatar,
  careerName,
  visibleCount,
  stickers,
}: ProfileIdentityCardProps) {
  const { t } = useTranslation('profile');
  const pickLabel = avatarUrl ? t('avatar.change') : t('avatar.add');
  return (
    <Card className="gap-4 pop-ink md:gap-6 md:p-8">
      <div className="flex items-center gap-5">
        <div className="relative flex-none">
          <Avatar name={name} src={avatarUrl} size="xl" />
          <label
            htmlFor={avatar.inputId}
            className="absolute -right-2 -bottom-2 flex size-10 cursor-pointer items-center justify-center rounded-full border-[3px] border-solid border-surface bg-ink text-surface has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-focus"
          >
            {avatar.busy ? <Spinner size={18} /> : <Icon name="camera" size={18} />}
            <span className="sr-only">{pickLabel}</span>
            <input
              id={avatar.inputId}
              type="file"
              accept={avatarAccept}
              disabled={avatar.busy}
              className="sr-only"
              onChange={(event) => {
                avatar.pick(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className="font-display text-t2 font-black tracking-[-0.02em] md:text-t1">{name}</h2>
          <div className="flex flex-wrap gap-2">
            <Chip tone="neutral" icon="lock" className="hidden md:inline-flex">
              {visibleCount > 0 ? t('identity.partial') : t('identity.private')}
            </Chip>
            <Link to="/trilha/trocar" className="no-underline">
              <Chip tone="teal">{t('about.career', { career: careerName })}</Chip>
            </Link>
          </div>
          <div className="hidden flex-wrap items-center gap-1 md:flex">
            <label
              htmlFor={avatar.inputId}
              aria-hidden="true"
              className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-3' })}
            >
              <Icon name="camera" size={18} />
              {pickLabel}
            </label>
            {avatarUrl ? (
              <button
                type="button"
                disabled={avatar.busy}
                onClick={avatar.remove}
                className={buttonVariants({ variant: 'ghost', size: 'sm' })}
              >
                {t('avatar.remove')}
              </button>
            ) : null}
          </div>
          <span className="hidden text-xs text-muted md:block">{t('avatar.hint')}</span>
        </div>
      </div>
      {stickers ? <StickerStrip shelf={stickers} /> : null}
    </Card>
  );
}
