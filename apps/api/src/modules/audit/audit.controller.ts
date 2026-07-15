import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { Roles } from '../../common/decorators/roles.decorator';
import { AuditService } from './audit.service';

@Controller('audit')
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get(':entityType/:entityId')
  @Roles(UserRole.supervisor, UserRole.admin)
  async getEntityAudit(
    @Param('entityType') entityType: string,
    @Param('entityId') entityId: string,
  ) {
    const logs = await this.auditService.getEntityAudit(entityType, entityId);
    if (!logs || logs.length === 0) {
      throw new NotFoundException('No audit logs found for this entity');
    }
    return logs;
  }
}
