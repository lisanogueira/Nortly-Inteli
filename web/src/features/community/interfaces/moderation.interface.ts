export type ReportTargetType = 'post' | 'reply' | 'room' | 'member';

export type ReportReason = 'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other';

export interface ReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
}

export interface ReportTarget {
  type: ReportTargetType;
  id: string;
}

export interface BlockTarget {
  id: string;
  name: string;
}
