export interface AuthHeadingProps {
  title: string;
  lead?: string;
}

export function AuthHeading({ title, lead }: AuthHeadingProps) {
  return (
    <>
      <h1 className="font-display text-[40px] leading-[1.05] font-black tracking-[-0.03em]">
        {title}
      </h1>
      {lead ? <p className="text-lead text-ink-2">{lead}</p> : null}
    </>
  );
}
