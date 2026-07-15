import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

describe('AuditController', () => {
  let controller: AuditController;
  let service: { getEntityAudit: jest.Mock };

  beforeEach(async () => {
    service = { getEntityAudit: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuditController],
      providers: [{ provide: AuditService, useValue: service }],
    }).compile();

    controller = module.get(AuditController);
  });

  describe('getEntityAudit', () => {
    it('delegates to service.getEntityAudit and returns the logs when present', async () => {
      const logs = [{ id: 'log-1', action: 'CREATE' }];
      service.getEntityAudit.mockResolvedValue(logs);

      const result = await controller.getEntityAudit('case', 'case-1');

      expect(service.getEntityAudit).toHaveBeenCalledWith('case', 'case-1');
      expect(result).toEqual(logs);
    });

    it('throws NotFoundException when the service returns an empty array', async () => {
      service.getEntityAudit.mockResolvedValue([]);

      await expect(controller.getEntityAudit('case', 'case-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws NotFoundException when the service returns null/undefined', async () => {
      service.getEntityAudit.mockResolvedValue(null);

      await expect(controller.getEntityAudit('case', 'case-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });
});
