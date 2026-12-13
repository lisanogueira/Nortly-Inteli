import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { idempotencyKeyHeader, readIdempotencyKey } from '../../common/idempotency-key';
import { getStaffPrincipal } from '../../common/staff-principal';
import { Staff } from '../../common/staff.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import type { FeatureFlagKey } from '../../settings';
import {
  flagBodySchema,
  flagKeyParamSchema,
  noticeCreateBodySchema,
  noticeIdParamSchema,
  noticeUpdateBodySchema,
  noticeVersionBodySchema,
  partnerCreateBodySchema,
  partnerIdParamSchema,
  partnerUpdateBodySchema,
  type FlagBody,
  type FlagView,
  type NoticeCreateBody,
  type NoticeUpdateBody,
  type NoticeVersionBody,
  type NoticeView,
  type PartnerCreateBody,
  type PartnerUpdateBody,
  type PartnerView,
  type Settings,
} from '../dtos/admin-settings.dto';
import { CreateNoticeUseCase } from '../use-cases/create-notice.use-case';
import { CreatePartnerUseCase } from '../use-cases/create-partner.use-case';
import { GetSettingsUseCase } from '../use-cases/get-settings.use-case';
import { PublishNoticeUseCase } from '../use-cases/publish-notice.use-case';
import { RetireNoticeUseCase } from '../use-cases/retire-notice.use-case';
import { SetFlagUseCase } from '../use-cases/set-flag.use-case';
import { UpdateNoticeUseCase } from '../use-cases/update-notice.use-case';
import { UpdatePartnerUseCase } from '../use-cases/update-partner.use-case';

@Controller('admin/settings')
export class AdminSettingsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetSettingsUseCase) private readonly getSettings: GetSettingsUseCase,
    @Inject(SetFlagUseCase) private readonly setFlag: SetFlagUseCase,
    @Inject(CreatePartnerUseCase) private readonly createPartner: CreatePartnerUseCase,
    @Inject(UpdatePartnerUseCase) private readonly updatePartner: UpdatePartnerUseCase,
    @Inject(CreateNoticeUseCase) private readonly createNotice: CreateNoticeUseCase,
    @Inject(UpdateNoticeUseCase) private readonly updateNotice: UpdateNoticeUseCase,
    @Inject(PublishNoticeUseCase) private readonly publishNotice: PublishNoticeUseCase,
    @Inject(RetireNoticeUseCase) private readonly retireNotice: RetireNoticeUseCase,
  ) {}

  @Get()
  @Staff('settings.manage')
  settings(): Promise<Settings> {
    return this.getSettings.execute();
  }

  @Put('flags/:key')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  flag(
    @Param('key', new ZodValidationPipe(flagKeyParamSchema)) key: FeatureFlagKey,
    @Body(new ZodValidationPipe(flagBodySchema)) body: FlagBody,
    @Req() request: FastifyRequest,
  ): Promise<FlagView> {
    return this.setFlag.execute({ key, body, ...this.mutationContext(request) });
  }

  @Post('partners')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  partnerCreation(
    @Body(new ZodValidationPipe(partnerCreateBodySchema)) body: PartnerCreateBody,
    @Req() request: FastifyRequest,
  ): Promise<PartnerView> {
    return this.createPartner.execute({ body, ...this.mutationContext(request) });
  }

  @Put('partners/:partnerId')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  partnerUpdate(
    @Param('partnerId', new ZodValidationPipe(partnerIdParamSchema)) partnerId: string,
    @Body(new ZodValidationPipe(partnerUpdateBodySchema)) body: PartnerUpdateBody,
    @Req() request: FastifyRequest,
  ): Promise<PartnerView> {
    return this.updatePartner.execute({ partnerId, body, ...this.mutationContext(request) });
  }

  @Post('notices')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  noticeCreation(
    @Body(new ZodValidationPipe(noticeCreateBodySchema)) body: NoticeCreateBody,
    @Req() request: FastifyRequest,
  ): Promise<NoticeView> {
    return this.createNotice.execute({ body, ...this.mutationContext(request) });
  }

  @Put('notices/:noticeId')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  noticeUpdate(
    @Param('noticeId', new ZodValidationPipe(noticeIdParamSchema)) noticeId: string,
    @Body(new ZodValidationPipe(noticeUpdateBodySchema)) body: NoticeUpdateBody,
    @Req() request: FastifyRequest,
  ): Promise<NoticeView> {
    return this.updateNotice.execute({ noticeId, body, ...this.mutationContext(request) });
  }

  @Post('notices/:noticeId/publish')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  noticePublication(
    @Param('noticeId', new ZodValidationPipe(noticeIdParamSchema)) noticeId: string,
    @Body(new ZodValidationPipe(noticeVersionBodySchema)) body: NoticeVersionBody,
    @Req() request: FastifyRequest,
  ): Promise<NoticeView> {
    return this.publishNotice.execute({ noticeId, body, ...this.mutationContext(request) });
  }

  @Post('notices/:noticeId/retire')
  @Staff('settings.manage')
  @HttpCode(HttpStatus.OK)
  noticeRetirement(
    @Param('noticeId', new ZodValidationPipe(noticeIdParamSchema)) noticeId: string,
    @Body(new ZodValidationPipe(noticeVersionBodySchema)) body: NoticeVersionBody,
    @Req() request: FastifyRequest,
  ): Promise<NoticeView> {
    return this.retireNotice.execute({ noticeId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
