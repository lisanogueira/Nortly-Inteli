import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { idempotencyKeyHeader, readIdempotencyKey } from '../../common/idempotency-key';
import { getStaffPrincipal } from '../../common/staff-principal';
import { Staff } from '../../common/staff.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { CatalogDraftView } from '../dtos/admin-catalog.dto';
import {
  convertTrailBodySchema,
  mentorTrailDecisionBodySchema,
  mentorTrailListQuerySchema,
  mentorTrailUndoBodySchema,
  trailIdParamSchema,
  type ConvertTrailBody,
  type MentorTrailDecisionBody,
  type MentorTrailDetail,
  type MentorTrailList,
  type MentorTrailListQuery,
  type MentorTrailUndoBody,
} from '../dtos/admin-mentor-trail.dto';
import { invalidQueryFailure } from '../dtos/admin-mentorship.dto';
import { ConvertMentorTrailUseCase } from '../use-cases/convert-mentor-trail.use-case';
import { DecideMentorTrailUseCase } from '../use-cases/decide-mentor-trail.use-case';
import { GetMentorTrailDetailUseCase } from '../use-cases/get-mentor-trail.use-case';
import { ListMentorTrailsUseCase } from '../use-cases/list-mentor-trails.use-case';
import { UndoMentorTrailDecisionUseCase } from '../use-cases/undo-mentor-trail-decision.use-case';

@Controller('admin/mentor-trails')
export class AdminMentorTrailsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListMentorTrailsUseCase) private readonly listTrails: ListMentorTrailsUseCase,
    @Inject(GetMentorTrailDetailUseCase) private readonly getDetail: GetMentorTrailDetailUseCase,
    @Inject(DecideMentorTrailUseCase) private readonly decide: DecideMentorTrailUseCase,
    @Inject(UndoMentorTrailDecisionUseCase) private readonly undo: UndoMentorTrailDecisionUseCase,
    @Inject(ConvertMentorTrailUseCase) private readonly convert: ConvertMentorTrailUseCase,
  ) {}

  @Get()
  @Staff('trail-proposal.decide')
  list(
    @Query(new ZodValidationPipe(mentorTrailListQuerySchema, invalidQueryFailure))
    query: MentorTrailListQuery,
  ): Promise<MentorTrailList> {
    return this.listTrails.execute(query);
  }

  @Get(':trailId')
  @Staff('trail-proposal.decide')
  detail(
    @Param('trailId', new ZodValidationPipe(trailIdParamSchema)) trailId: string,
  ): Promise<MentorTrailDetail> {
    return this.getDetail.execute(trailId);
  }

  @Post(':trailId/decision')
  @Staff('trail-proposal.decide')
  @HttpCode(HttpStatus.OK)
  decision(
    @Param('trailId', new ZodValidationPipe(trailIdParamSchema)) trailId: string,
    @Body(new ZodValidationPipe(mentorTrailDecisionBodySchema)) body: MentorTrailDecisionBody,
    @Req() request: FastifyRequest,
  ): Promise<MentorTrailDetail> {
    return this.decide.execute({ trailId, body, ...this.mutationContext(request) });
  }

  @Post(':trailId/decision/undo')
  @Staff('trail-proposal.decide')
  @HttpCode(HttpStatus.OK)
  undoDecision(
    @Param('trailId', new ZodValidationPipe(trailIdParamSchema)) trailId: string,
    @Body(new ZodValidationPipe(mentorTrailUndoBodySchema)) body: MentorTrailUndoBody,
    @Req() request: FastifyRequest,
  ): Promise<MentorTrailDetail> {
    return this.undo.execute({ trailId, body, ...this.mutationContext(request) });
  }

  @Post(':trailId/draft')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  toDraft(
    @Param('trailId', new ZodValidationPipe(trailIdParamSchema)) trailId: string,
    @Body(new ZodValidationPipe(convertTrailBodySchema)) body: ConvertTrailBody,
    @Req() request: FastifyRequest,
  ): Promise<CatalogDraftView> {
    return this.convert.execute({ trailId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
