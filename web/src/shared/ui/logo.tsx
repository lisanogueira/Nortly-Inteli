import { cn } from '@/shared/lib/cn';

const symbolAspectRatio = 425 / 600;

export interface LogoMarkProps {
  height?: number;
  className?: string;
}

export function LogoMark({ height = 36, className }: LogoMarkProps) {
  return (
    <img
      src="/brand/nortly-symbol.png"
      alt=""
      aria-hidden="true"
      width={Math.round(height * symbolAspectRatio)}
      height={height}
      className={cn('block flex-none', className)}
    />
  );
}

export interface LogoProps {
  size?: 'md' | 'lg';
  onColor?: boolean;
  className?: string;
}

export function Logo({ size = 'md', onColor = false, className }: LogoProps) {
  const large = size === 'lg';
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      {onColor ? (
        <span className="flex flex-none items-center justify-center rounded-14 bg-surface px-2 py-1.5">
          <LogoMark height={large ? 32 : 28} />
        </span>
      ) : (
        <LogoMark height={large ? 40 : 34} />
      )}
      <span
        className={cn(
          'font-display font-extrabold tracking-[-0.04em] text-ink',
          large ? 'text-[32px] leading-[40px]' : 'text-[28px] leading-[36px]',
        )}
      >
        nortly<span className="text-teal-deep">.</span>
      </span>
    </span>
  );
}
