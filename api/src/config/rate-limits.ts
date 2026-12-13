export interface RateLimitRule {
  max: number;
  timeWindow: number;
}

export const rateLimits = {
  login: { max: 10, timeWindow: 60_000 },
  passwordForgot: { max: 5, timeWindow: 15 * 60_000 },
  passwordReset: { max: 10, timeWindow: 15 * 60_000 },
  register: { max: 10, timeWindow: 60 * 60_000 },
  connectProfile: { max: 10, timeWindow: 60_000 },
  avatarUpload: { max: 20, timeWindow: 60 * 60_000 },
  oauthCallback: { max: 30, timeWindow: 60_000 },
  refresh: { max: 60, timeWindow: 60_000 },
  discovery: { max: 60, timeWindow: 60_000 },
  communityPost: { max: 60, timeWindow: 60 * 60_000 },
  communityReply: { max: 120, timeWindow: 60 * 60_000 },
  communityLike: { max: 120, timeWindow: 60_000 },
  communityReport: { max: 30, timeWindow: 60 * 60_000 },
  communityBlock: { max: 30, timeWindow: 60 * 60_000 },
  analyzeResume: { max: 3, timeWindow: 60_000 },
  roomCreate: { max: 20, timeWindow: 60 * 60_000 },
} as const satisfies Record<string, RateLimitRule>;

export const loginFailureLimit = {
  max: 10,
  timeWindow: 15 * 60_000,
} as const satisfies RateLimitRule;

export const loginFailureTrackedEmails = 10_000;
