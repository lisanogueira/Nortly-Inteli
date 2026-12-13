type Tool = 'resume' | 'interview';

export interface UsageSnapshot {
  tier: 'free' | 'paid';
  limit: number;
  used: Record<Tool, number>;
}

export interface ToolUsageView {
  used: number;
  remaining: number;
}

export interface AiUsageView {
  tier: 'free' | 'paid';
  limit: number;
  resume: ToolUsageView;
  interview: ToolUsageView;
}

function toolUsage(used: number, limit: number): ToolUsageView {
  return { used: Math.min(used, limit), remaining: Math.max(0, limit - used) };
}

export function usageView(snapshot: UsageSnapshot): AiUsageView {
  return {
    tier: snapshot.tier,
    limit: snapshot.limit,
    resume: toolUsage(snapshot.used.resume, snapshot.limit),
    interview: toolUsage(snapshot.used.interview, snapshot.limit),
  };
}
