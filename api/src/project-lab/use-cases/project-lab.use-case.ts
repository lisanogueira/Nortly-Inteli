import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import { challenges, findChallenge, type Challenge } from '../domain/challenges';
import { assess, indicators, type Indicator, type SelfAssessment } from '../domain/rubric';
import type { SaveSessionBody } from '../dtos/project-lab.dto';
import {
  PROJECT_LAB_REPOSITORY,
  type ProjectLabRepository,
} from '../interfaces/project-lab.repository';

export interface CatalogResponse {
  challenges: Challenge[];
  indicators: Indicator[];
}

export interface SessionView {
  id: string;
  challengeId: string;
  challengeTitle: string;
  role: string;
  reflection: string;
  createdAt: string;
  assessment: SelfAssessment;
}

export interface SessionListResponse {
  sessions: SessionView[];
}

@Injectable()
export class ProjectLabUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PROJECT_LAB_REPOSITORY) private readonly sessions: ProjectLabRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  catalog(): CatalogResponse {
    return { challenges, indicators };
  }

  async save(userId: string, body: SaveSessionBody): Promise<SessionView> {
    const challenge = findChallenge(body.challengeId);
    if (!challenge) throw new NotFoundError('Desafio não encontrado.', 'challenge_not_found');
    const missing = indicators.filter((indicator) => body.ratings[indicator.id] === undefined);
    if (missing.length > 0 || Object.keys(body.ratings).length !== indicators.length) {
      throw new UnprocessableError('ratings_incomplete', 'Avalie todos os indicadores.');
    }
    const assessment = assess(body.ratings);
    const record = {
      id: newId(),
      userId,
      challengeId: challenge.id,
      role: body.role,
      ratings: body.ratings,
      reflection: body.reflection,
      total: assessment.total,
      createdAt: this.clock.now(),
    };
    return await this.database.transaction(async (tx) => {
      await this.sessions.create(tx, record);
      return {
        id: record.id,
        challengeId: challenge.id,
        challengeTitle: challenge.title,
        role: record.role,
        reflection: record.reflection,
        createdAt: record.createdAt.toISOString(),
        assessment,
      };
    });
  }

  list(userId: string): Promise<SessionListResponse> {
    return this.database.transaction(async (tx) => {
      const rows = await this.sessions.listByUser(tx, userId);
      return {
        sessions: rows.map((row) => ({
          id: row.id,
          challengeId: row.challengeId,
          challengeTitle: findChallenge(row.challengeId)?.title ?? row.challengeId,
          role: row.role,
          reflection: row.reflection,
          createdAt: row.createdAt.toISOString(),
          assessment: assess(row.ratings),
        })),
      };
    });
  }
}
