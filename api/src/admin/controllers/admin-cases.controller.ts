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
  caseDecisionBodySchema,
  caseIdParamSchema,
  caseListQuerySchema,
  caseUndoBodySchema,
  type CaseDecisionBody,
  type CaseDetail,
  type CaseList,
  type CaseListQuery,
  type CaseUndoBody,
} from '../dtos/admin-case.dto';
import { invalidQueryFailure } from '../dtos/admin-mentorship.dto';
import { DecideCaseUseCase } from '../use-cases/decide-case.use-case';
import { GetCaseUseCase } from '../use-cases/get-case.use-case';
import { ListCasesUseCase } from '../use-cases/list-cases.use-case';
import { UndoCaseDecisionUseCase } from '../use-cases/undo-case-decision.use-case';

@Controller('admin/cases')
export class AdminCasesController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListCasesUseCase) private readonly listCases: ListCasesUseCase,
    @Inject(GetCaseUseCase) private readonly getCase: GetCaseUseCase,
    @Inject(DecideCaseUseCase) private readonly decide: DecideCaseUseCase,
    @Inject(UndoCaseDecisionUseCase) private readonly undo: UndoCaseDecisionUseCase,
  ) {}

  @Get()
  @Staff('case.decide')
  list(
    @Query(new ZodValidationPipe(caseListQuerySchema, invalidQueryFailure)) query: CaseListQuery,
  ): Promise<CaseList> {
    return this.listCases.execute(query);
  }

  @Get(':caseId')
  @Staff('case.decide')
  detail(
    @Param('caseId', new ZodValidationPipe(caseIdParamSchema)) caseId: string,
  ): Promise<CaseDetail> {
    return this.getCase.execute(caseId);
  }

  @Post(':caseId/decision')
  @Staff('case.decide')
  @HttpCode(HttpStatus.OK)
  decision(
    @Param('caseId', new ZodValidationPipe(caseIdParamSchema)) caseId: string,
    @Body(new ZodValidationPipe(caseDecisionBodySchema)) body: CaseDecisionBody,
    @Req() request: FastifyRequest,
  ): Promise<CaseDetail> {
    return this.decide.execute({ caseId, body, ...this.mutationContext(request) });
  }

  @Post(':caseId/decision/undo')
  @Staff('case.decide')
  @HttpCode(HttpStatus.OK)
  undoDecision(
    @Param('caseId', new ZodValidationPipe(caseIdParamSchema)) caseId: string,
    @Body(new ZodValidationPipe(caseUndoBodySchema)) body: CaseUndoBody,
    @Req() request: FastifyRequest,
  ): Promise<CaseDetail> {
    return this.undo.execute({ caseId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
