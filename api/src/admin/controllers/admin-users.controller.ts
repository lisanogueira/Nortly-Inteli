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
import { invalidQueryFailure } from '../dtos/admin-mentorship.dto';
import {
  banBodySchema,
  deletionBodySchema,
  reactivationBodySchema,
  suspensionBodySchema,
  userIdParamSchema,
  userListQuerySchema,
  type AdminUserDetail,
  type AdminUserList,
  type BanBody,
  type DeletionBody,
  type ReactivationBody,
  type SuspensionBody,
  type UserListQuery,
} from '../dtos/admin-user.dto';
import { BanUserUseCase } from '../use-cases/ban-user.use-case';
import { DeleteUserUseCase } from '../use-cases/delete-user.use-case';
import { GetAdminUserUseCase } from '../use-cases/get-admin-user.use-case';
import { ReactivateUserUseCase } from '../use-cases/reactivate-user.use-case';
import { SearchUsersUseCase } from '../use-cases/search-users.use-case';
import { SuspendUserUseCase } from '../use-cases/suspend-user.use-case';

@Controller('admin/users')
export class AdminUsersController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(SearchUsersUseCase) private readonly searchUsers: SearchUsersUseCase,
    @Inject(GetAdminUserUseCase) private readonly getUser: GetAdminUserUseCase,
    @Inject(SuspendUserUseCase) private readonly suspend: SuspendUserUseCase,
    @Inject(ReactivateUserUseCase) private readonly reactivate: ReactivateUserUseCase,
    @Inject(BanUserUseCase) private readonly banUser: BanUserUseCase,
    @Inject(DeleteUserUseCase) private readonly deleteUser: DeleteUserUseCase,
  ) {}

  @Get()
  @Staff('account.manage')
  list(
    @Query(new ZodValidationPipe(userListQuerySchema, invalidQueryFailure)) query: UserListQuery,
  ): Promise<AdminUserList> {
    return this.searchUsers.execute(query);
  }

  @Get(':userId')
  @Staff('account.manage')
  detail(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
  ): Promise<AdminUserDetail> {
    return this.getUser.execute(userId);
  }

  @Post(':userId/suspension')
  @Staff('account.manage')
  @HttpCode(HttpStatus.OK)
  suspension(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(suspensionBodySchema)) body: SuspensionBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminUserDetail> {
    return this.suspend.execute({ userId, body, ...this.mutationContext(request) });
  }

  @Post(':userId/reactivation')
  @Staff('account.manage')
  @HttpCode(HttpStatus.OK)
  reactivation(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(reactivationBodySchema)) body: ReactivationBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminUserDetail> {
    return this.reactivate.execute({ userId, body, ...this.mutationContext(request) });
  }

  @Post(':userId/ban')
  @Staff('account.destroy', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  ban(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(banBodySchema)) body: BanBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminUserDetail> {
    return this.banUser.execute({ userId, body, ...this.mutationContext(request) });
  }

  @Post(':userId/deletion')
  @Staff('account.destroy', { recentMfa: true })
  @HttpCode(HttpStatus.OK)
  deletion(
    @Param('userId', new ZodValidationPipe(userIdParamSchema)) userId: string,
    @Body(new ZodValidationPipe(deletionBodySchema)) body: DeletionBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminUserDetail> {
    return this.deleteUser.execute({ userId, body, ...this.mutationContext(request) });
  }

  private mutationContext(request: FastifyRequest) {
    const principal = getStaffPrincipal(this.cls);
    return {
      idempotencyKey: readIdempotencyKey(request.headers[idempotencyKeyHeader]),
      actor: { id: principal.memberId, role: principal.role, requestId: request.id },
    };
  }
}
