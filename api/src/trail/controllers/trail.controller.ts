import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  switchTrailBodySchema,
  type SwitchTrailBody,
  type Trail,
  type TrailCareers,
  type TrailCompletion,
} from '../dtos/trail.dto';
import { GetTrailCompletionUseCase } from '../use-cases/get-trail-completion.use-case';
import { GetTrailUseCase } from '../use-cases/get-trail.use-case';
import { ListTrailCareersUseCase } from '../use-cases/list-trail-careers.use-case';
import { SwitchTrailUseCase } from '../use-cases/switch-trail.use-case';

@Controller('trail')
export class TrailController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetTrailUseCase) private readonly getTrail: GetTrailUseCase,
    @Inject(GetTrailCompletionUseCase)
    private readonly getCompletion: GetTrailCompletionUseCase,
    @Inject(ListTrailCareersUseCase) private readonly listCareers: ListTrailCareersUseCase,
    @Inject(SwitchTrailUseCase) private readonly switchTrail: SwitchTrailUseCase,
  ) {}

  @Get()
  trail(): Promise<Trail> {
    return this.getTrail.execute(getPrincipal(this.cls).userId);
  }

  @Get('completion')
  completion(): Promise<TrailCompletion> {
    return this.getCompletion.execute(getPrincipal(this.cls).userId);
  }

  @Get('careers')
  careers(): Promise<TrailCareers> {
    return this.listCareers.execute(getPrincipal(this.cls).userId);
  }

  @Post('switch')
  @HttpCode(HttpStatus.OK)
  switch(
    @Body(new ZodValidationPipe(switchTrailBodySchema)) body: SwitchTrailBody,
  ): Promise<Trail> {
    return this.switchTrail.execute(getPrincipal(this.cls).userId, body.careerId);
  }
}
