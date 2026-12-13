import { Controller, Get, Inject } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getStaffPrincipal } from '../../common/staff-principal';
import { Staff } from '../../common/staff.decorator';
import type { Overview } from '../dtos/admin-overview.dto';
import { GetOverviewUseCase } from '../use-cases/get-overview.use-case';

@Controller('admin/overview')
export class AdminOverviewController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetOverviewUseCase) private readonly getOverview: GetOverviewUseCase,
  ) {}

  @Get()
  @Staff('overview.read')
  overview(): Promise<Overview> {
    return this.getOverview.execute(getStaffPrincipal(this.cls).role);
  }
}
