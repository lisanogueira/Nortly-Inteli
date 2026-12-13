import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRepository,
} from './interfaces/mentor-trail.repository';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRepository,
} from './interfaces/mentorship.repository';

export interface MentorFacts {
  userId: string;
  jobTitle: string;
  bio: string;
  trailsPublished: number;
}

@Injectable()
export class Mentors {
  constructor(
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
  ) {}

  verifiedAmong(tx: Tx, userIds: readonly string[]): Promise<Set<string>> {
    return this.mentorships.verifiedAmong(tx, userIds);
  }

  async listVerified(tx: Tx): Promise<MentorFacts[]> {
    const records = await this.mentorships.listVerified(tx);
    const counts = await this.trails.countApproved(
      tx,
      records.map((record) => record.userId),
    );
    return records.map((record) => ({
      userId: record.userId,
      jobTitle: record.jobTitle,
      bio: record.bio,
      trailsPublished: counts.get(record.userId) ?? 0,
    }));
  }

  async find(tx: Tx, userId: string): Promise<MentorFacts | null> {
    if (!(await this.mentorships.verifiedAmong(tx, [userId])).has(userId)) return null;
    const record = await this.mentorships.find(tx, userId);
    if (!record) return null;
    const counts = await this.trails.countApproved(tx, [userId]);
    return {
      userId,
      jobTitle: record.jobTitle,
      bio: record.bio,
      trailsPublished: counts.get(userId) ?? 0,
    };
  }
}
