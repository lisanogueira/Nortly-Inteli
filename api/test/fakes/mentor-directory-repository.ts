import type {
  MentorDirectoryRepository,
  MentorStats,
} from '../../src/community/interfaces/mentor-directory.repository';

export class FakeMentorDirectoryRepository implements MentorDirectoryRepository {
  readonly stats = new Map<string, MentorStats>();

  statsOf(_tx: unknown, mentorIds: readonly string[]): Promise<Map<string, MentorStats>> {
    return Promise.resolve(
      new Map([...this.stats].filter(([mentorId]) => mentorIds.includes(mentorId))),
    );
  }
}
