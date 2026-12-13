import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  applicationBodySchema,
  trailBodySchema,
  type ApplicationBody,
  type MentorTrailState,
  type MentorshipState,
  type TrailBody,
} from '../dtos/mentorship.dto';
import { ApplyMentorshipUseCase } from '../use-cases/apply-mentorship.use-case';
import { ConnectLinkedinUseCase } from '../use-cases/connect-linkedin.use-case';
import { GetMentorTrailUseCase } from '../use-cases/get-mentor-trail.use-case';
import { GetMentorshipUseCase } from '../use-cases/get-mentorship.use-case';
import { SubmitMentorTrailUseCase } from '../use-cases/submit-mentor-trail.use-case';

const failures = {
  application: { code: 'invalid_application', message: 'Invalid application' },
  trail: { code: 'invalid_trail', message: 'Invalid mentor trail' },
};

@Controller('mentorship')
export class MentorshipController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetMentorshipUseCase) private readonly getMentorship: GetMentorshipUseCase,
    @Inject(ConnectLinkedinUseCase) private readonly connectLinkedin: ConnectLinkedinUseCase,
    @Inject(ApplyMentorshipUseCase) private readonly apply: ApplyMentorshipUseCase,
    @Inject(GetMentorTrailUseCase) private readonly getTrail: GetMentorTrailUseCase,
    @Inject(SubmitMentorTrailUseCase) private readonly submitTrail: SubmitMentorTrailUseCase,
  ) {}

  @Get()
  state(): Promise<MentorshipState> {
    return this.getMentorship.execute(getPrincipal(this.cls).userId);
  }

  @Post('linkedin')
  @HttpCode(HttpStatus.OK)
  linkedin(): Promise<MentorshipState> {
    return this.connectLinkedin.execute(getPrincipal(this.cls).userId);
  }

  @Post('application')
  application(
    @Body(new ZodValidationPipe(applicationBodySchema, failures.application)) body: ApplicationBody,
  ): Promise<MentorshipState> {
    return this.apply.execute(getPrincipal(this.cls).userId, body);
  }

  @Get('trail')
  trail(): Promise<MentorTrailState> {
    return this.getTrail.execute(getPrincipal(this.cls).userId);
  }

  @Post('trail')
  submit(
    @Body(new ZodValidationPipe(trailBodySchema, failures.trail)) body: TrailBody,
  ): Promise<MentorTrailState> {
    return this.submitTrail.execute(getPrincipal(this.cls).userId, body);
  }
}
