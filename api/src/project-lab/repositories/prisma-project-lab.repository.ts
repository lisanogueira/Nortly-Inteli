import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import type { Tx } from '../../database/tx';
import type {
  ProjectLabRepository,
  ProjectLabSessionRecord,
} from '../interfaces/project-lab.repository';

const ratingsSchema = z.record(z.string(), z.number());

@Injectable()
export class PrismaProjectLabRepository implements ProjectLabRepository {
  async create(tx: Tx, session: ProjectLabSessionRecord): Promise<void> {
    await tx.projectLabSession.create({ data: { ...session, ratings: { ...session.ratings } } });
  }

  async listByUser(tx: Tx, userId: string): Promise<ProjectLabSessionRecord[]> {
    const rows = await tx.projectLabSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map((row) => ({ ...row, ratings: ratingsSchema.parse(row.ratings) }));
  }
}
