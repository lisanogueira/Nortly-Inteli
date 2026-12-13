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
import {
  inviteCreateBodySchema,
  inviteIdParamSchema,
  memberIdParamSchema,
  memberReasonBodySchema,
  memberRoleBodySchema,
  type InviteCreateBody,
  type InviteView,
  type MemberReasonBody,
  type MemberRoleBody,
  type MemberView,
  type Team,
} from '../dtos/admin-team.dto';
import { ChangeMemberRoleUseCase } from '../use-cases/change-member-role.use-case';
import { CreateInviteUseCase } from '../use-cases/create-invite.use-case';
import { GetTeamUseCase } from '../use-cases/get-team.use-case';
import { ResendInviteUseCase } from '../use-cases/resend-invite.use-case';
import { ResetMemberMfaUseCase } from '../use-cases/reset-member-mfa.use-case';
import { RevokeInviteUseCase } from '../use-cases/revoke-invite.use-case';
import { RevokeMemberUseCase } from '../use-cases/revoke-member.use-case';

@Controller('admin/team')
export class AdminTeamController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetTeamUseCase) private readonly getTeam: GetTeamUseCase,
    @Inject(CreateInviteUseCase) private readonly createInvite: CreateInviteUseCase,
    @Inject(ResendInviteUseCase) private readonly resendInvite: ResendInviteUseCase,
    @Inject(RevokeInviteUseCase) private readonly revokeInvite: RevokeInviteUseCase,
    @Inject(ChangeMemberRoleUseCase) private readonly changeRole: ChangeMemberRoleUseCase,
    @Inject(RevokeMemberUseCase) private readonly revokeMember: RevokeMemberUseCase,
    @Inject(ResetMemberMfaUseCase) private readonly resetMfa: ResetMemberMfaUseCase,
  ) {}

  @Get()
  @Staff('team.manage')
  team(): Promise<Team> {
    return this.getTeam.execute();
  }

  @Post('invites')
  @Staff('team.manage', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  inviteCreation(
    @Body(new ZodValidationPipe(inviteCreateBodySchema)) body: InviteCreateBody,
    @Req() request: FastifyRequest,
  ): Promise<InviteView> {
    return this.createInvite.execute({ body, ...this.mutationContext(request) });
  }

  @Post('invites/:inviteId/resend')
  @Staff('team.manage')
  @HttpCode(HttpStatus.OK)
  inviteResend(
    @Param('inviteId', new ZodValidationPipe(inviteIdParamSchema)) inviteId: string,
    @Req() request: FastifyRequest,
  ): Promise<InviteView> {
    return this.resendInvite.execute({ inviteId, ...this.mutationContext(request) });
  }

  @Post('invites/:inviteId/revoke')
  @Staff('team.manage')
  @HttpCode(HttpStatus.OK)
  inviteRevocation(
    @Param('inviteId', new ZodValidationPipe(inviteIdParamSchema)) inviteId: string,
    @Req() request: FastifyRequest,
  ): Promise<InviteView> {
    return this.revokeInvite.execute({ inviteId, ...this.mutationContext(request) });
  }

  @Put('members/:memberId/role')
  @Staff('team.manage', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  memberRole(
    @Param('memberId', new ZodValidationPipe(memberIdParamSchema)) memberId: string,
    @Body(new ZodValidationPipe(memberRoleBodySchema)) body: MemberRoleBody,
    @Req() request: FastifyRequest,
  ): Promise<MemberView> {
    return this.changeRole.execute({ memberId, body, ...this.mutationContext(request) });
  }

  @Post('members/:memberId/revoke')
  @Staff('team.manage', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  memberRevocation(
    @Param('memberId', new ZodValidationPipe(memberIdParamSchema)) memberId: string,
    @Body(new ZodValidationPipe(memberReasonBodySchema)) body: MemberReasonBody,
    @Req() request: FastifyRequest,
  ): Promise<MemberView> {
    return this.revokeMember.execute({ memberId, body, ...this.mutationContext(request) });
  }

  @Post('members/:memberId/mfa-reset')
  @Staff('team.manage', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  memberMfaReset(
    @Param('memberId', new ZodValidationPipe(memberIdParamSchema)) memberId: string,
    @Body(new ZodValidationPipe(memberReasonBodySchema)) body: MemberReasonBody,
    @Req() request: FastifyRequest,
  ): Promise<MemberView> {
    return this.resetMfa.execute({ memberId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
