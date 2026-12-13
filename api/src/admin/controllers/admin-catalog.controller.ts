import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { z } from 'zod';
import { idempotencyKeyHeader, readIdempotencyKey } from '../../common/idempotency-key';
import { getStaffPrincipal } from '../../common/staff-principal';
import { Staff } from '../../common/staff.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { careerDraftDocumentSchema, type CareerPreview } from '../../content';
import {
  careerIdParamSchema,
  createCareerBodySchema,
  createDraftBodySchema,
  discardDraftQuerySchema,
  draftIdParamSchema,
  publishDraftBodySchema,
  unpublishBodySchema,
  type CareerAdminItem,
  type CareerDetail,
  type CatalogDraftView,
  type CreateCareerBody,
  type CreateDraftBody,
  type DiscardDraftQuery,
  type PublishDraftBody,
  type UnpublishBody,
  type PublishResult,
} from '../dtos/admin-catalog.dto';
import { CreateCareerUseCase } from '../use-cases/create-career.use-case';
import { CreateDraftUseCase } from '../use-cases/create-draft.use-case';
import { DiscardDraftUseCase } from '../use-cases/discard-draft.use-case';
import { GetCatalogCareerUseCase } from '../use-cases/get-catalog-career.use-case';
import { GetDraftUseCase } from '../use-cases/get-draft.use-case';
import { ListCatalogCareersUseCase } from '../use-cases/list-catalog-careers.use-case';
import { PreviewDraftUseCase } from '../use-cases/preview-draft.use-case';
import { PublishDraftUseCase } from '../use-cases/publish-draft.use-case';
import { RepublishCareerUseCase } from '../use-cases/republish-career.use-case';
import { SaveDraftUseCase } from '../use-cases/save-draft.use-case';
import { UnpublishCareerUseCase } from '../use-cases/unpublish-career.use-case';

const saveDraftBodySchema = z.object({
  content: careerDraftDocumentSchema,
  version: z.number().int().min(1),
});

type SaveDraftBody = z.output<typeof saveDraftBodySchema>;

@Controller('admin/catalog')
export class AdminCatalogController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListCatalogCareersUseCase) private readonly listCareers: ListCatalogCareersUseCase,
    @Inject(GetCatalogCareerUseCase) private readonly getCareer: GetCatalogCareerUseCase,
    @Inject(CreateCareerUseCase) private readonly createCareer: CreateCareerUseCase,
    @Inject(CreateDraftUseCase) private readonly createDraft: CreateDraftUseCase,
    @Inject(GetDraftUseCase) private readonly getDraft: GetDraftUseCase,
    @Inject(SaveDraftUseCase) private readonly saveDraft: SaveDraftUseCase,
    @Inject(PreviewDraftUseCase) private readonly previewDraft: PreviewDraftUseCase,
    @Inject(DiscardDraftUseCase) private readonly discardDraft: DiscardDraftUseCase,
    @Inject(PublishDraftUseCase) private readonly publishDraft: PublishDraftUseCase,
    @Inject(UnpublishCareerUseCase) private readonly unpublishCareer: UnpublishCareerUseCase,
    @Inject(RepublishCareerUseCase) private readonly republishCareer: RepublishCareerUseCase,
  ) {}

  @Get('careers')
  @Staff('catalog.edit')
  careers(): Promise<CareerAdminItem[]> {
    return this.listCareers.execute();
  }

  @Post('careers')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  create(
    @Body(new ZodValidationPipe(createCareerBodySchema)) body: CreateCareerBody,
    @Req() request: FastifyRequest,
  ): Promise<CareerAdminItem> {
    return this.createCareer.execute({ body, ...this.mutationContext(request) });
  }

  @Get('careers/:careerId')
  @Staff('catalog.edit')
  career(
    @Param('careerId', new ZodValidationPipe(careerIdParamSchema)) careerId: string,
  ): Promise<CareerDetail> {
    return this.getCareer.execute(careerId);
  }

  @Post('careers/:careerId/drafts')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  draft(
    @Param('careerId', new ZodValidationPipe(careerIdParamSchema)) careerId: string,
    @Body(new ZodValidationPipe(createDraftBodySchema)) body: CreateDraftBody,
    @Req() request: FastifyRequest,
  ): Promise<CatalogDraftView> {
    return this.createDraft.execute({ careerId, body, ...this.mutationContext(request) });
  }

  @Get('drafts/:draftId')
  @Staff('catalog.edit')
  getOne(
    @Param('draftId', new ZodValidationPipe(draftIdParamSchema)) draftId: string,
  ): Promise<CatalogDraftView> {
    return this.getDraft.execute(draftId);
  }

  @Get('drafts/:draftId/preview')
  @Staff('catalog.edit')
  preview(
    @Param('draftId', new ZodValidationPipe(draftIdParamSchema)) draftId: string,
  ): Promise<CareerPreview> {
    return this.previewDraft.execute(draftId);
  }

  @Put('drafts/:draftId')
  @Staff('catalog.edit')
  save(
    @Param('draftId', new ZodValidationPipe(draftIdParamSchema)) draftId: string,
    @Body(new ZodValidationPipe(saveDraftBodySchema)) body: SaveDraftBody,
    @Req() request: FastifyRequest,
  ): Promise<CatalogDraftView> {
    const { actor } = this.mutationContext(request);
    return this.saveDraft.execute({ draftId, content: body.content, version: body.version, actor });
  }

  @Delete('drafts/:draftId')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  discard(
    @Param('draftId', new ZodValidationPipe(draftIdParamSchema)) draftId: string,
    @Query(new ZodValidationPipe(discardDraftQuerySchema)) query: DiscardDraftQuery,
    @Req() request: FastifyRequest,
  ): Promise<{ ok: true }> {
    return this.discardDraft.execute({
      draftId,
      version: query.version,
      ...this.mutationContext(request),
    });
  }

  @Post('drafts/:draftId/publish')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  publish(
    @Param('draftId', new ZodValidationPipe(draftIdParamSchema)) draftId: string,
    @Body(new ZodValidationPipe(publishDraftBodySchema)) body: PublishDraftBody,
    @Req() request: FastifyRequest,
  ): Promise<PublishResult> {
    return this.publishDraft.execute({ draftId, body, ...this.mutationContext(request) });
  }

  @Post('careers/:careerId/unpublish')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  unpublish(
    @Param('careerId', new ZodValidationPipe(careerIdParamSchema)) careerId: string,
    @Body(new ZodValidationPipe(unpublishBodySchema)) body: UnpublishBody,
    @Req() request: FastifyRequest,
  ): Promise<CareerAdminItem> {
    return this.unpublishCareer.execute({ careerId, body, ...this.mutationContext(request) });
  }

  @Post('careers/:careerId/republish')
  @Staff('catalog.edit')
  @HttpCode(HttpStatus.OK)
  republish(
    @Param('careerId', new ZodValidationPipe(careerIdParamSchema)) careerId: string,
    @Req() request: FastifyRequest,
  ): Promise<CareerAdminItem> {
    return this.republishCareer.execute({ careerId, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
