export interface QuestionHeadingProps {
  title: string;
  lead?: string | undefined;
  kicker?: string | undefined;
}

export function QuestionHeading({ title, lead, kicker }: QuestionHeadingProps) {
  return (
    <div className="flex flex-col gap-2">
      {kicker ? <span className="text-kick font-semibold text-muted">{kicker}</span> : null}
      <h1 className="text-t1 font-extrabold tracking-[-0.02em] text-balance">{title}</h1>
      {lead ? <p className="text-lead text-ink-2">{lead}</p> : null}
    </div>
  );
}
