import { Controller, Get, Inject } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import type { ShellSummary } from '../dtos/summary.dto';
import { GetShellSummaryUseCase } from '../use-cases/get-shell-summary.use-case';

@Controller('me')
export class ShellController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetShellSummaryUseCase) private readonly getSummary: GetShellSummaryUseCase,
  ) {}

  @Get('summary')
  summary(): Promise<ShellSummary> {
    return this.getSummary.execute(getPrincipal(this.cls).userId);
  }
}
