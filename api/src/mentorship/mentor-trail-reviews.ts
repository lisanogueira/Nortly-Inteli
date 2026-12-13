import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { NotFoundError } from '../common/app-error';
import { cursorInstant, decodeCursor, encodeCursor, invalidCursor } from '../common/cursor';
import type { Tx } from '../database/tx';
import {
  MENTOR_TRAIL_DECISION_REPOSITORY,
  type MentorTrailDecisionRecord,
  type MentorTrailDecisionRepository,
} from './interfaces/mentor-trail-decision.repository';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRecord,
  type MentorTrailRepository,
  type MentorTrailStatus,
  type TrailCandidate,
  type TrailReviewCursor,
} from './interfaces/mentor-trail.repository';

export interface TrailReviewRequest {
  status: MentorTrailStatus | null;
  mentorId: string | null;
  careerId: string | null;
  cursor: string | null;
  limit: number;
}

export interface TrailReviewPage {
  items: TrailCandidate[];
  nextCursor: string | null;
}

export interface TrailReviewDetail {
  candidate: TrailCandidate;
  previous: MentorTrailRecord[];
  decisions: MentorTrailDecisionRecord[];
  superseded: boolean;
}

const reviewModes = ['all', 'review', 'approved', 'adjust', 'refused'] as const;

const reviewCursorSchema = z.tuple([
  z.enum(reviewModes),
  z.string().nullable(),
  z.string().nullable(),
  cursorInstant,
  z.string().min(1).max(64),
]);

function readCursor(raw: string, request: TrailReviewRequest): TrailReviewCursor {
  const [mode, mentorId, careerId, at, id] = decodeCursor(raw, reviewCursorSchema);
  const sameFilter =
    mode === (request.status ?? 'all') &&
    mentorId === request.mentorId &&
    careerId === request.careerId;
  if (!sameFilter) throw invalidCursor();
  return { at, id };
}

@Injectable()
export class MentorTrailReviews {
  constructor(
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
    @Inject(MENTOR_TRAIL_DECISION_REPOSITORY)
    private readonly decisions: MentorTrailDecisionRepository,
  ) {}

  async inReviewCount(tx: Tx): Promise<number> {
    return (await this.trails.listInReview(tx)).length;
  }

  async list(tx: Tx, request: TrailReviewRequest): Promise<TrailReviewPage> {
    const after = request.cursor === null ? null : readCursor(request.cursor, request);
    const rows = await this.trails.listForReview(tx, {
      status: request.status,
      mentorId: request.mentorId,
      careerId: request.careerId,
      after,
      limit: request.limit + 1,
    });
    const items = rows.slice(0, request.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > request.limit && last
        ? encodeCursor([
            request.status ?? 'all',
            request.mentorId,
            request.careerId,
            last.submittedAt.toISOString(),
            last.id,
          ])
        : null;
    return { items, nextCursor };
  }

  async detail(tx: Tx, trailId: string): Promise<TrailReviewDetail> {
    const candidate = await this.trails.findCandidate(tx, trailId);
    if (!candidate) throw new NotFoundError('Mentor trail not found', 'trail_not_found');
    const previous = await this.trails.listEarlier(tx, candidate);
    const decisions = await this.decisions.listFor(tx, trailId);
    const latest = await this.trails.latestOf(tx, candidate.mentorId);
    return { candidate, previous, decisions, superseded: latest?.id !== candidate.id };
  }
}
