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
import {
  invalidQueryFailure,
  mentorshipDecisionBodySchema,
  mentorshipListQuerySchema,
  mentorshipUndoBodySchema,
  userIdParamSchema,
  type MentorshipDecisionBody,
  type MentorshipDetail,
  type MentorshipList,
  type MentorshipListQuery,
  type MentorshipUndoBody,
} from '../dtos/admin-mentorship.dto';
import { DecideMentorshipUseCase } from '../use-cases/decide-mentorship.use-case';
import { GetMentorshipDetailUseCase } from '../use-cases/get-mentorship.use-case';
import { ListMentorshipsUseCase } from '../use-cases/list-mentorships.use-case';
import { UndoMentorshipDecisionUseCase } from '../use-cases/undo-mentorship-decision.use-case';

@Controller('admin/mentorships')
export class AdminMentorshipsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListMentorshipsUseCase) private readonly listMentorships: ListMentorshipsUseCase,
    @Inject(GetMentorshipDetailUseCase) private readonly getDetail: GetMentorshipDetailUseCase,
    @Inject(DecideMentorshipUseCase) private readonly decide: DecideMentorshipUseCase,
    @Inject(UndoMentorshipDecisionUseCase) private readonly undo: UndoMentorshipDecisionUseCase,
  ) {}

  @Get()
  @Staff('mentorship.decide')
  list(
    @Query(new ZodValidationPipe(mentorshipListQuerySchema, invalidQueryFailure))
    query: MentorshipListQuery,
  ): Promise<MentorshipList> {
    return this.listMentorships.execute(query);
  }

  @Get(':userId')
  @Staff('mentorship.decide')
  detail(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
  ): Promise<MentorshipDetail> {
    return this.getDetail.execute(userId);
  }

  @Post(':userId/decision')
  @Staff('mentorship.decide')
  @HttpCode(HttpStatus.OK)
  decision(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(mentorshipDecisionBodySchema)) body: MentorshipDecisionBody,
    @Req() request: FastifyRequest,
  ): Promise<MentorshipDetail> {
    return this.decide.execute({ userId, body, ...this.mutationContext(request) });
  }

  @Post(':userId/decision/undo')
  @Staff('mentorship.decide')
  @HttpCode(HttpStatus.OK)
  undoDecision(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(mentorshipUndoBodySchema)) body: MentorshipUndoBody,
    @Req() request: FastifyRequest,
  ): Promise<MentorshipDetail> {
    return this.undo.execute({ userId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
