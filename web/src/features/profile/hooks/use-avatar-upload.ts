import { useId } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { summaryKeys } from '@/features/shell';
import { useToast } from '@/shared/ui/toast-context';
import type { ProfileOverview } from '../interfaces/profile.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

export const avatarAccept = 'image/jpeg,image/png,image/webp';

const acceptedTypes = avatarAccept.split(',');
const maxFileBytes = 8 * 1024 * 1024;
const outputSize = 320;

async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas_unavailable');
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    outputSize,
    outputSize,
  );
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

export function useAvatarUpload() {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const inputId = useId();

  function apply(avatarUrl: string | null) {
    const current = queryClient.getQueryData<ProfileOverview>(profileKeys.overview());
    if (current) {
      queryClient.setQueryData<ProfileOverview>(profileKeys.overview(), { ...current, avatarUrl });
    }
    void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
  }

  const upload = useMutation({
    mutationFn: async (file: File) => profileService.updateAvatar(await toAvatarDataUrl(file)),
    onSuccess: (avatarUrl) => {
      apply(avatarUrl);
      toast.success(t('avatar.saved'));
    },
    onError: () => {
      toast.error(t('avatar.error'));
    },
  });

  const remove = useMutation({
    mutationFn: () => profileService.removeAvatar(),
    onSuccess: (avatarUrl) => {
      apply(avatarUrl);
      toast.success(t('avatar.removed'));
    },
    onError: () => {
      toast.error(t('avatar.error'));
    },
  });

  return {
    inputId,
    busy: upload.isPending || remove.isPending,
    pick: (file: File | undefined) => {
      if (!file) return;
      if (!acceptedTypes.includes(file.type)) {
        toast.error(t('avatar.invalidType'));
        return;
      }
      if (file.size > maxFileBytes) {
        toast.error(t('avatar.tooLarge'));
        return;
      }
      upload.mutate(file);
    },
    remove: () => {
      remove.mutate();
    },
  };
}

export type AvatarController = ReturnType<typeof useAvatarUpload>;
