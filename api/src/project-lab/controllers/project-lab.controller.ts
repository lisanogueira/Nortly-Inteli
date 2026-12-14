import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { saveSessionSchema, type SaveSessionBody } from '../dtos/project-lab.dto';
import {
  ProjectLabUseCase,
  type CatalogResponse,
  type SessionListResponse,
} from '../use-cases/project-lab.use-case';

type SessionView = Awaited<ReturnType<ProjectLabUseCase['save']>>;

@Controller('project-lab')
export class ProjectLabController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ProjectLabUseCase) private readonly projectLab: ProjectLabUseCase,
  ) {}

  @Get('challenges')
  catalog(): CatalogResponse {
    return this.projectLab.catalog();
  }

  @Get('sessions')
  list(): Promise<SessionListResponse> {
    return this.projectLab.list(getPrincipal(this.cls).userId);
  }

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  save(
    @Body(new ZodValidationPipe(saveSessionSchema)) body: SaveSessionBody,
  ): Promise<SessionView> {
    return this.projectLab.save(getPrincipal(this.cls).userId, body);
  }
}
