import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditLogInput {
  entityType: string;
  entityId: string;
  userId: string;
  action: string;
  reason?: string;
  before?: Record<string, any>;
  after?: Record<string, any>;
}

@Injectable()
export class AuditService {
  private logger = new Logger(AuditService.name);

  constructor(private prisma: PrismaService) {}

  async log(input: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          entityType: input.entityType,
          entityId: input.entityId,
          actorUserId: input.userId,
          action: input.action,
          metaJson: {
            ...(input.reason ? { reason: input.reason } : {}),
            ...(input.before ? { before: input.before } : {}),
            ...(input.after ? { after: input.after } : {}),
          },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to write audit log: ${error}`);
    }
  }

  async getEntityAudit(entityType: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { entityType, entityId },
      orderBy: { occurredAt: 'asc' },
    });
  }
}
