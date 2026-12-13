import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  helpedBodySchema,
  reportRecommendationBodySchema,
  type HelpedBody,
  type Ok,
  type ReportRecommendationBody,
  type StageDetails,
} from '../dtos/trail.dto';
import { GetStageUseCase } from '../use-cases/get-stage.use-case';
import { ReportRecommendationUseCase } from '../use-cases/report-recommendation.use-case';
import { SetRecommendationHelpedUseCase } from '../use-cases/set-recommendation-helped.use-case';

@Controller('stages')
export class StageController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetStageUseCase) private readonly getStage: GetStageUseCase,
    @Inject(SetRecommendationHelpedUseCase)
    private readonly setHelped: SetRecommendationHelpedUseCase,
    @Inject(ReportRecommendationUseCase) private readonly report: ReportRecommendationUseCase,
  ) {}

  @Get(':stageId')
  stage(@Param('stageId') stageId: string): Promise<StageDetails> {
    return this.getStage.execute(getPrincipal(this.cls).userId, stageId);
  }

  @Post(':stageId/recommendation/helped')
  @HttpCode(HttpStatus.OK)
  async helped(
    @Param('stageId') stageId: string,
    @Body(new ZodValidationPipe(helpedBodySchema)) body: HelpedBody,
  ): Promise<Ok> {
    await this.setHelped.execute(getPrincipal(this.cls).userId, stageId, body.helped);
    return { ok: true };
  }

  @Post(':stageId/recommendation/report')
  @HttpCode(HttpStatus.OK)
  async reportRecommendation(
    @Param('stageId') stageId: string,
    @Body(new ZodValidationPipe(reportRecommendationBodySchema)) body: ReportRecommendationBody,
  ): Promise<Ok> {
    await this.report.execute(getPrincipal(this.cls).userId, stageId, body?.reason ?? 'other');
    return { ok: true };
  }
}
