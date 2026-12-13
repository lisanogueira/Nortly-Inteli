const barPattern = [
  0.3, 0.55, 0.85, 0.4, 1, 0.6, 0.3, 0.9, 0.5, 0.95, 0.35, 0.7, 0.2, 0.8, 0.45, 0.9, 0.3, 0.55,
];
const minBarPx = 16;
const maxBarPx = 66;

export interface MicLevelMeterProps {
  level: number;
  label: string;
}

export function MicLevelMeter({ level, label }: MicLevelMeterProps) {
  const percent = Math.round(Math.min(1, Math.max(0, level)) * 100);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="flex h-[72px] items-center gap-1.5"
    >
      {barPattern.map((weight, index) => (
        <i
          key={index}
          className="block w-2 rounded-[4px] bg-azul transition-[height] duration-100"
          style={{ height: `${minBarPx + weight * (percent / 100) * (maxBarPx - minBarPx)}px` }}
        />
      ))}
    </div>
  );
}
