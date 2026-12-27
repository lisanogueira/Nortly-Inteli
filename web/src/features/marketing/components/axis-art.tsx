const outline = {
  stroke: 'var(--color-ink)',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const stroke = { ...outline, fill: 'none' } as const;

export type AxisArtKind = 'prova' | 'perfil' | 'projeto';

function ProvaArt() {
  return (
    <>
      <rect x="22" y="18" width="56" height="70" rx="10" {...outline} fill="var(--color-surface)" />
      <rect
        x="31"
        y="27"
        width="38"
        height="14"
        rx="4"
        {...outline}
        fill="var(--color-teal-tint)"
      />
      <path d="M34 34h10" {...stroke} />
      <circle cx="36" cy="54" r="3.5" fill="var(--color-ink)" />
      <circle cx="50" cy="54" r="3.5" fill="var(--color-ink)" />
      <circle
        cx="64"
        cy="54"
        r="3.5"
        fill="var(--color-brasa)"
        stroke="var(--color-ink)"
        strokeWidth={2}
      />
      <circle cx="36" cy="68" r="3.5" fill="var(--color-ink)" />
      <circle cx="50" cy="68" r="3.5" fill="var(--color-ink)" />
      <rect
        x="60"
        y="64"
        width="8"
        height="16"
        rx="3"
        fill="var(--color-ouro)"
        stroke="var(--color-ink)"
        strokeWidth={2}
      />
      <circle cx="36" cy="80" r="3.5" fill="var(--color-ink)" />
      <circle cx="50" cy="80" r="3.5" fill="var(--color-ink)" />
      <path d="M84 22l6-6M88 32h8M84 12l2-6" {...stroke} />
    </>
  );
}

function PerfilArt() {
  return (
    <>
      <path d="M24 16h40l14 14v60H24z" {...outline} fill="var(--color-surface)" />
      <path d="M64 16v14h14" {...stroke} />
      <path d="M33 42h32M33 52h36M33 62h24M33 72h30" {...stroke} />
      <path
        d="M70 88l22-34 9 6-22 34-11 4z"
        fill="var(--color-ouro)"
        stroke="var(--color-ink)"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path d="M88 60l9 6" {...stroke} />
      <path d="M12 30c2-6 6-8 10-8M14 40h-6" {...stroke} />
    </>
  );
}

function ProjetoArt() {
  return (
    <>
      <circle cx="30" cy="40" r="11" {...outline} fill="var(--color-surface)" />
      <circle cx="58" cy="30" r="11" {...outline} fill="var(--color-ouro)" />
      <circle cx="86" cy="40" r="11" {...outline} fill="var(--color-surface)" />
      <path d="M14 82c0-14 8-22 16-22s16 8 16 22" {...outline} fill="var(--color-teal)" />
      <path d="M42 74c0-16 8-24 16-24s16 8 16 24" {...outline} fill="var(--color-surface)" />
      <path d="M70 82c0-14 8-22 16-22s16 8 16 22" {...outline} fill="var(--color-violet)" />
      <path d="M48 10c4-4 16-4 20 0M40 14l-4-4M76 14l4-4" {...stroke} />
    </>
  );
}

export function AxisArt({ kind, className }: { kind: AxisArtKind; className?: string }) {
  return (
    <svg viewBox="0 0 112 100" aria-hidden="true" className={className}>
      {kind === 'prova' ? <ProvaArt /> : null}
      {kind === 'perfil' ? <PerfilArt /> : null}
      {kind === 'projeto' ? <ProjetoArt /> : null}
    </svg>
  );
}
