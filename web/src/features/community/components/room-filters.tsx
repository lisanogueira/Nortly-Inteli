import { useTranslation } from 'react-i18next';
import { Pill } from '@/shared/ui/pill';
import { useCareerNames } from '../hooks/use-career-names';
import type { CareerFilter, SlotFilter } from '../hooks/use-rooms-tab';

const slotOptions: SlotFilter[] = ['all', 'now', 'tonight', 'tomorrow'];

export interface RoomFiltersProps {
  career: CareerFilter;
  slot: SlotFilter;
  onCareer: (career: CareerFilter) => void;
  onSlot: (slot: SlotFilter) => void;
}

export function RoomFilters({ career, slot, onCareer, onSlot }: RoomFiltersProps) {
  const { t } = useTranslation('community');
  const { options } = useCareerNames();
  const careers = [{ id: 'all', name: t('rooms.all') }, ...options];
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
      <div
        role="group"
        aria-label={t('rooms.trailFilter')}
        className="hidden flex-wrap items-center gap-2 md:flex"
      >
        <span className="w-full text-kick font-semibold text-muted sm:w-auto">
          {t('rooms.trailFilter')}
        </span>
        {careers.map((item) => (
          <Pill
            key={item.id}
            selected={career === item.id}
            onClick={() => {
              onCareer(item.id);
            }}
          >
            {item.name}
          </Pill>
        ))}
      </div>
      <div
        role="group"
        aria-label={t('rooms.timeFilter')}
        className="flex flex-wrap items-center gap-2"
      >
        <span className="hidden text-kick font-semibold text-muted md:block">
          {t('rooms.timeFilter')}
        </span>
        {slotOptions.map((item) => (
          <Pill
            key={item}
            selected={slot === item}
            onClick={() => {
              onSlot(item);
            }}
          >
            {item === 'all' ? t('rooms.slotAll') : t(`rooms.slots.${item}`)}
          </Pill>
        ))}
      </div>
    </div>
  );
}
