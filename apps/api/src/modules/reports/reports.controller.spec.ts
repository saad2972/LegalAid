import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('ReportsController', () => {
  let controller: ReportsController;
  let service: {
    getCaseVolume: jest.Mock;
    getResolutionTime: jest.Mock;
    getOutcomes: jest.Mock;
    getUtilisation: jest.Mock;
    getCaseStateHistory: jest.Mock;
    getAIInteractionLog: jest.Mock;
  };

  const admin: AuthenticatedUser = { userId: 'admin-1', role: UserRole.admin, scope: { cities: [], domains: [] } };

  function mockResponse(acceptHeader?: string) {
    return {
      get: jest.fn().mockReturnValue(acceptHeader),
      setHeader: jest.fn(),
      send: jest.fn(),
      json: jest.fn(),
    };
  }

  beforeEach(async () => {
    service = {
      getCaseVolume: jest.fn(),
      getResolutionTime: jest.fn(),
      getOutcomes: jest.fn(),
      getUtilisation: jest.fn(),
      getCaseStateHistory: jest.fn(),
      getAIInteractionLog: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [{ provide: ReportsService, useValue: service }],
    }).compile();

    controller = module.get(ReportsController);
  });

  describe('getCaseVolume', () => {
    it('returns JSON when the Accept header does not request CSV', async () => {
      const data = [{ groupKey: 'family', count: 3 }];
      service.getCaseVolume.mockResolvedValue(data);
      const res = mockResponse('application/json');

      await controller.getCaseVolume(admin, { groupBy: 'domain' }, res as any);

      expect(service.getCaseVolume).toHaveBeenCalledWith(admin, undefined, undefined, 'domain', undefined);
      expect(res.json).toHaveBeenCalledWith(data);
      expect(res.send).not.toHaveBeenCalled();
    });

    it('returns CSV when the Accept header requests text/csv', async () => {
      const data = [{ groupKey: 'family', count: 3 }, { groupKey: 'tenancy', count: 2 }];
      service.getCaseVolume.mockResolvedValue(data);
      const res = mockResponse('text/csv');

      await controller.getCaseVolume(admin, { groupBy: 'domain' }, res as any);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="case-volume.csv"',
      );
      expect(res.send).toHaveBeenCalledWith('groupKey,count\nfamily,3\ntenancy,2');
      expect(res.json).not.toHaveBeenCalled();
    });

    it('parses valid from/to dates and passes them through to the service', async () => {
      service.getCaseVolume.mockResolvedValue([]);
      const res = mockResponse();

      await controller.getCaseVolume(admin, { from: '2026-01-01', to: '2026-02-01', groupBy: 'month' }, res as any);

      expect(service.getCaseVolume).toHaveBeenCalledWith(
        admin,
        new Date('2026-01-01'),
        new Date('2026-02-01'),
        'month',
        undefined,
      );
    });

    it('passes an admin-supplied city straight through to the service', async () => {
      service.getCaseVolume.mockResolvedValue([]);
      const res = mockResponse();

      await controller.getCaseVolume(admin, { groupBy: 'domain', city: 'city-a' }, res as any);

      expect(service.getCaseVolume).toHaveBeenCalledWith(admin, undefined, undefined, 'domain', 'city-a');
    });

    it('throws BadRequestException for an invalid from date', async () => {
      const res = mockResponse();

      await expect(
        controller.getCaseVolume(admin, { from: 'not-a-date', groupBy: 'domain' }, res as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(service.getCaseVolume).not.toHaveBeenCalled();
    });

    it('throws BadRequestException for an invalid to date', async () => {
      const res = mockResponse();

      await expect(
        controller.getCaseVolume(admin, { from: '2026-01-01', to: 'not-a-date', groupBy: 'domain' }, res as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(service.getCaseVolume).not.toHaveBeenCalled();
    });
  });

  describe('getResolutionTime', () => {
    it('returns JSON when Accept header does not request CSV', async () => {
      const data = { median: 5, p90: 10, cases: [] };
      service.getResolutionTime.mockResolvedValue(data);
      const res = mockResponse('application/json');

      await controller.getResolutionTime(admin, {}, res as any);

      expect(res.json).toHaveBeenCalledWith(data);
    });

    it('returns CSV of the cases array when Accept header requests text/csv', async () => {
      const data = {
        median: 5,
        p90: 10,
        cases: [{ caseId: 'c1', volunteer: 'Jane', status: 'resolved', daysToResolve: 4 }],
      };
      service.getResolutionTime.mockResolvedValue(data);
      const res = mockResponse('text/csv');

      await controller.getResolutionTime(admin, {}, res as any);

      expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(res.send).toHaveBeenCalledWith('caseId,volunteer,status,daysToResolve\nc1,Jane,resolved,4');
    });
  });

  describe('getOutcomes', () => {
    it('returns JSON when Accept header does not request CSV', async () => {
      const data = [{ outcome: 'won', count: 2 }];
      service.getOutcomes.mockResolvedValue(data);
      const res = mockResponse('application/json');

      await controller.getOutcomes(admin, {}, res as any);

      expect(res.json).toHaveBeenCalledWith(data);
    });

    it('returns CSV when Accept header requests text/csv', async () => {
      const data = [{ outcome: 'won', count: 2 }];
      service.getOutcomes.mockResolvedValue(data);
      const res = mockResponse('text/csv');

      await controller.getOutcomes(admin, {}, res as any);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="outcomes.csv"',
      );
      expect(res.send).toHaveBeenCalledWith('outcome,count\nwon,2');
    });
  });

  describe('getUtilisation', () => {
    it('returns JSON when Accept header does not request CSV', async () => {
      const data = [
        { volunteerId: 'v1', volunteerName: 'Jane', assignedCases: 2, capacity: 5, utilisation: 40 },
      ];
      service.getUtilisation.mockResolvedValue(data);
      const res = mockResponse('application/json');

      await controller.getUtilisation(admin, {}, res as any);

      expect(res.json).toHaveBeenCalledWith(data);
    });

    it('returns CSV when Accept header requests text/csv', async () => {
      const data = [
        { volunteerId: 'v1', volunteerName: 'Jane', assignedCases: 2, capacity: 5, utilisation: 40 },
      ];
      service.getUtilisation.mockResolvedValue(data);
      const res = mockResponse('text/csv');

      await controller.getUtilisation(admin, {}, res as any);

      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="utilisation.csv"',
      );
      expect(res.send).toHaveBeenCalledWith(
        'volunteerId,volunteerName,assignedCases,capacity,utilisation\nv1,Jane,2,5,40',
      );
    });
  });

  describe('getCaseStateHistory', () => {
    it('returns CSV of state-history rows when Accept header requests text/csv', async () => {
      const data = [
        { caseId: 'c1', fromState: 'NEW', toState: 'TRIAGED', actorName: 'System', reason: '', occurredAt: '2026-01-01T00:00:00.000Z' },
      ];
      service.getCaseStateHistory.mockResolvedValue(data);
      const res = mockResponse('text/csv');

      await controller.getCaseStateHistory(admin, {}, res as any);

      expect(service.getCaseStateHistory).toHaveBeenCalledWith(admin, undefined, undefined, undefined);
      expect(res.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="case-state-history.csv"',
      );
    });
  });

  describe('getAIInteractionLog', () => {
    it('returns JSON when Accept header does not request CSV', async () => {
      const data = [{ id: 'log-1', caseId: 'c1', feature: 'classify_query', status: 'success', reasonCode: '', latencyMs: 120, createdAt: '2026-01-01T00:00:00.000Z' }];
      service.getAIInteractionLog.mockResolvedValue(data);
      const res = mockResponse('application/json');

      await controller.getAIInteractionLog(admin, { city: 'city-a' }, res as any);

      expect(service.getAIInteractionLog).toHaveBeenCalledWith(admin, undefined, undefined, 'city-a');
      expect(res.json).toHaveBeenCalledWith(data);
    });
  });
});
