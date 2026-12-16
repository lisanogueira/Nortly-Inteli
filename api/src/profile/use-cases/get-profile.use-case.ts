import { Inject, Injectable } from '@nestjs/common';
import {
  PLAN_TIER_READER,
  USER_REPOSITORY,
  type PlanTierReader,
  type UserRepository,
} from '../../auth';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { StudyDays, XpLedger } from '../../progress';
import { Trails } from '../../trail';
import { Avatars } from '../avatars';
import { situationValues, targetCourseValues, type ProfileOverview } from '../dtos/profile.dto';
import { Profiles } from '../profiles';

function knownSituation(value: string | null): ProfileOverview['situation'] {
  return situationValues.find((situation) => situation === value) ?? null;
}

function knownCourse(value: string | null): ProfileOverview['targetCourse'] {
  return targetCourseValues.find((course) => course === value) ?? null;
}

@Injectable()
export class GetProfileUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(Avatars) private readonly avatars: Avatars,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
  ) {}

  execute(userId: string): Promise<ProfileOverview> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const user = await this.users.findById(tx, userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      const { career } = await this.trails.require(tx, userId);
      const record = await this.profiles.find(tx, userId);
      const avatarUrl = await this.avatars.ownUrl(tx, userId);
      const totals = await this.ledger.totals(tx, userId, now);
      const streak = await this.studyDays.streak(tx, userId, now);
      const plan = await this.planTiers.tierOf(tx, userId);
      return {
        name: user.name,
        avatarUrl,
        plan,
        privacy: record.privacy,
        preview: {
          careerName: career.name,
          level: totals.level.level,
          streakDays: streak.current,
          xpTotal: totals.total,
          xpToNextLevel: totals.level.toNextLevel,
        },
        situation: knownSituation(record.situation),
        jobTitle: record.jobTitle,
        targetCourse: knownCourse(record.targetCourse),
        connections: record.connections,
        maxNotificationsPerDay: productRules.pushPerDay,
      };
    });
  }
}
