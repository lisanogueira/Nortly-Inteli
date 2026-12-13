export interface AuthHeadingProps {
  title: string;
  lead?: string;
}

export function AuthHeading({ title, lead }: AuthHeadingProps) {
  return (
    <>
      <h1 className="text-[40px] leading-[48px] font-extrabold tracking-[-0.02em]">{title}</h1>
      {lead ? <p className="text-lead text-ink-2">{lead}</p> : null}
    </>
  );
}
