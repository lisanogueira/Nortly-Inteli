import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  invalidWeekFailure,
  weekQuerySchema,
  type WeekQuery,
  type WeeklyRanking,
} from '../dtos/ranking.dto';
import { GetWeeklyRankingUseCase } from '../use-cases/get-weekly-ranking.use-case';

@Controller('ranking')
export class RankingController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetWeeklyRankingUseCase) private readonly getRanking: GetWeeklyRankingUseCase,
  ) {}

  @Get('weekly')
  weekly(
    @Query('week', new ZodValidationPipe(weekQuerySchema, invalidWeekFailure)) week: WeekQuery,
  ): Promise<WeeklyRanking> {
    return this.getRanking.execute(getPrincipal(this.cls).userId, week);
  }
}
