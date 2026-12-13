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
  Res,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { clearSessionCookies } from '../../auth';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { ENV, type Env } from '../../config/env';
import {
  deleteAccountBodySchema,
  type AccountInfo,
  type DeleteAccountBody,
  type DeleteAccountResult,
  type Ok,
} from '../dtos/account.dto';
import { ClearSavedResultsUseCase } from '../use-cases/clear-saved-results.use-case';
import { DeleteAccountUseCase } from '../use-cases/delete-account.use-case';
import { GetAccountUseCase } from '../use-cases/get-account.use-case';
import { SendPasswordResetUseCase } from '../use-cases/send-password-reset.use-case';
import { UnblockPersonUseCase } from '../use-cases/unblock-person.use-case';

const confirmationRequired = {
  code: 'confirmation_required',
  message: 'Type EXCLUIR to confirm',
};

@Controller('account')
export class AccountController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetAccountUseCase) private readonly getAccount: GetAccountUseCase,
    @Inject(UnblockPersonUseCase) private readonly unblockPerson: UnblockPersonUseCase,
    @Inject(ClearSavedResultsUseCase) private readonly clearSaved: ClearSavedResultsUseCase,
    @Inject(SendPasswordResetUseCase) private readonly sendReset: SendPasswordResetUseCase,
    @Inject(DeleteAccountUseCase) private readonly deleteAccount: DeleteAccountUseCase,
  ) {}

  @Get()
  account(): Promise<AccountInfo> {
    return this.getAccount.execute(getPrincipal(this.cls).userId);
  }

  @Delete()
  async remove(
    @Body(new ZodValidationPipe(deleteAccountBodySchema, confirmationRequired))
    body: DeleteAccountBody,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<DeleteAccountResult> {
    const result = await this.deleteAccount.execute(
      getPrincipal(this.cls).userId,
      body.confirmation,
    );
    clearSessionCookies(reply, this.env);
    return result;
  }

  @Delete('blocks/:personId')
  unblock(@Param('personId') personId: string): Promise<AccountInfo> {
    return this.unblockPerson.execute(getPrincipal(this.cls).userId, personId);
  }

  @Delete('saved-results/:kind')
  clearResults(@Param('kind') kind: string): Promise<AccountInfo> {
    return this.clearSaved.execute(getPrincipal(this.cls).userId, kind);
  }

  @Post('password-reset')
  @HttpCode(HttpStatus.OK)
  passwordReset(): Promise<Ok> {
    return this.sendReset.execute(getPrincipal(this.cls).userId);
  }
}
