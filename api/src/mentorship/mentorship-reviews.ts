import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { NotFoundError } from '../common/app-error';
import { cursorInstant, decodeCursor, encodeCursor, invalidCursor } from '../common/cursor';
import type { Tx } from '../database/tx';
import { reviewDeadline } from './domain/review-deadline';
import {
  MENTORSHIP_DECISION_REPOSITORY,
  type MentorshipDecisionRecord,
  type MentorshipDecisionRepository,
} from './interfaces/mentorship-decision.repository';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipApplicationRecord,
  type MentorshipCandidate,
  type MentorshipRepository,
  type MentorshipReviewCursor,
  type MentorshipStatus,
} from './interfaces/mentorship.repository';

export interface MentorshipReviewRequest {
  status: MentorshipStatus | null;
  search: string | null;
  cursor: string | null;
  limit: number;
}

export interface MentorshipReviewPage {
  items: MentorshipCandidate[];
  nextCursor: string | null;
}

export interface MentorshipReviewDetail {
  candidate: MentorshipCandidate;
  applications: MentorshipApplicationRecord[];
  decisions: MentorshipDecisionRecord[];
}

const reviewModes = ['all', 'pending', 'verified', 'refused'] as const;

type ReviewMode = (typeof reviewModes)[number];

const reviewCursorSchema = z.tuple([
  z.enum(reviewModes),
  cursorInstant.nullable(),
  z.string().min(1).max(64),
]);

function ordersByDecision(mode: ReviewMode): boolean {
  return mode === 'verified' || mode === 'refused';
}

function sortKey(candidate: MentorshipCandidate, mode: ReviewMode): Date | null {
  return ordersByDecision(mode) ? candidate.decidedAt : candidate.submittedAt;
}

function readCursor(raw: string, mode: ReviewMode): MentorshipReviewCursor {
  const [cursorMode, at, userId] = decodeCursor(raw, reviewCursorSchema);
  if (cursorMode !== mode || (at === null && !ordersByDecision(mode))) throw invalidCursor();
  return { at, userId };
}

@Injectable()
export class MentorshipReviews {
  constructor(
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(MENTORSHIP_DECISION_REPOSITORY)
    private readonly decisions: MentorshipDecisionRepository,
  ) {}

  async pendingDeadlines(tx: Tx): Promise<Date[]> {
    const pending = await this.mentorships.listPending(tx);
    return pending.map((candidate) => reviewDeadline(candidate.submittedAt));
  }

  async list(tx: Tx, request: MentorshipReviewRequest): Promise<MentorshipReviewPage> {
    const mode: ReviewMode = request.status ?? 'all';
    const after = request.cursor === null ? null : readCursor(request.cursor, mode);
    const rows = await this.mentorships.listForReview(tx, {
      status: request.status,
      search: request.search,
      after,
      limit: request.limit + 1,
    });
    const items = rows.slice(0, request.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > request.limit && last
        ? encodeCursor([mode, sortKey(last, mode)?.toISOString() ?? null, last.userId])
        : null;
    return { items, nextCursor };
  }

  async detail(tx: Tx, userId: string): Promise<MentorshipReviewDetail> {
    const candidate = await this.mentorships.findCandidate(tx, userId);
    if (!candidate) throw new NotFoundError('Mentorship request not found', 'mentorship_not_found');
    const applications = await this.mentorships.listApplications(tx, userId);
    const decisions = await this.decisions.listFor(tx, userId);
    return { candidate, applications, decisions };
  }
}
