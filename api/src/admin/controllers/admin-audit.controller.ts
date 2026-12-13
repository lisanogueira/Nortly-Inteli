import { Controller, Get, Inject, Query } from '@nestjs/common';
import { Staff } from '../../common/staff.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { auditListQuerySchema, type AuditList, type AuditListQuery } from '../dtos/admin-audit.dto';
import { invalidQueryFailure } from '../dtos/admin-mentorship.dto';
import { ListAuditUseCase } from '../use-cases/list-audit.use-case';

@Controller('admin/audit')
export class AdminAuditController {
  constructor(@Inject(ListAuditUseCase) private readonly listAudit: ListAuditUseCase) {}

  @Get()
  @Staff('audit.read')
  list(
    @Query(new ZodValidationPipe(auditListQuerySchema, invalidQueryFailure))
    query: AuditListQuery,
  ): Promise<AuditList> {
    return this.listAudit.execute(query);
  }
}
