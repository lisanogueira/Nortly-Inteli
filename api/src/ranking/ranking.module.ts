import { Module } from '@nestjs/common';
import { AuthModule } from '../auth';
import { CLOCK, systemClock } from '../common/clock';
import { TrailModule } from '../trail';
import { RankingController } from './controllers/ranking.controller';
import { WEEKLY_XP_REPOSITORY } from './interfaces/weekly-xp.repository';
import { RankingBoard } from './ranking-board';
import { PrismaWeeklyXpRepository } from './repositories/prisma-weekly-xp.repository';
import { GetWeeklyRankingUseCase } from './use-cases/get-weekly-ranking.use-case';

@Module({
  imports: [AuthModule, TrailModule],
  controllers: [RankingController],
  providers: [
    { provide: WEEKLY_XP_REPOSITORY, useClass: PrismaWeeklyXpRepository },
    { provide: CLOCK, useValue: systemClock },
    RankingBoard,
    GetWeeklyRankingUseCase,
  ],
  exports: [RankingBoard],
})
export class RankingModule {}
