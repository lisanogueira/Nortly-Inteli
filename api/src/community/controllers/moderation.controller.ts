import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { rateLimits } from '../../config/rate-limits';
import {
  blockBodySchema,
  reportBodySchema,
  type BlockBody,
  type Ok,
  type ReportBody,
} from '../dtos/moderation.dto';
import { BlockPersonUseCase } from '../use-cases/block-person.use-case';
import { ReportContentUseCase } from '../use-cases/report-content.use-case';

const failures = {
  report: { code: 'invalid_report', message: 'Invalid report' },
  block: { code: 'invalid_block', message: 'Invalid block' },
};

@Controller('community')
export class ModerationController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ReportContentUseCase) private readonly reportContent: ReportContentUseCase,
    @Inject(BlockPersonUseCase) private readonly blockPerson: BlockPersonUseCase,
  ) {}

  @RateLimit(rateLimits.communityReport)
  @Post('reports')
  report(
    @Body(new ZodValidationPipe(reportBodySchema, failures.report)) body: ReportBody,
  ): Promise<Ok> {
    return this.reportContent.execute(getPrincipal(this.cls).userId, body);
  }

  @RateLimit(rateLimits.communityBlock)
  @Post('blocks')
  block(
    @Body(new ZodValidationPipe(blockBodySchema, failures.block)) body: BlockBody,
  ): Promise<Ok> {
    return this.blockPerson.execute(getPrincipal(this.cls).userId, body);
  }
}
