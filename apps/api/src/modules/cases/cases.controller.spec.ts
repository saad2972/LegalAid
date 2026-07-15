import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@legalaid/shared';
import { CasesController } from './cases.controller';
import { CasesService } from './cases.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('CasesController', () => {
  let controller: CasesController;
  let service: {
    create: jest.Mock;
    list: jest.Mock;
    findOne: jest.Mock;
    claim: jest.Mock;
    assign: jest.Mock;
    release: jest.Mock;
    transitionGeneric: jest.Mock;
    submitOutcome: jest.Mock;
    reopen: jest.Mock;
    getAudit: jest.Mock;
    getUrgentAlerts: jest.Mock;
    getOutcomePrediction: jest.Mock;
    getCityCapacityBottlenecks: jest.Mock;
    getAdminDashboardSummary: jest.Mock;
  };

  const citizenUser: AuthenticatedUser = { userId: 'cit-1', role: UserRole.citizen, scope: { cities: [], domains: [] } };
  const volunteerUser: AuthenticatedUser = {
    userId: 'vol-1',
    role: UserRole.volunteer,
    scope: { cities: ['Cairo'], domains: ['housing'] },
  };
  const supervisorUser: AuthenticatedUser = {
    userId: 'sup-1',
    role: UserRole.supervisor,
    scope: { cities: ['Cairo'], domains: ['housing'] },
  };

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      list: jest.fn(),
      findOne: jest.fn(),
      claim: jest.fn(),
      assign: jest.fn(),
      release: jest.fn(),
      transitionGeneric: jest.fn(),
      submitOutcome: jest.fn(),
      reopen: jest.fn(),
      getAudit: jest.fn(),
      getUrgentAlerts: jest.fn(),
      getOutcomePrediction: jest.fn(),
      getCityCapacityBottlenecks: jest.fn(),
      getAdminDashboardSummary: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CasesController],
      providers: [{ provide: CasesService, useValue: service }],
    }).compile();

    controller = module.get(CasesController);
  });

  it('create delegates to service.create with user and dto', async () => {
    const dto = { title: 'Eviction notice', description: 'Landlord issue' } as any;
    service.create.mockResolvedValue({ id: 'case-1', status: 'NEW' });

    const result = await controller.create(citizenUser, dto);

    expect(service.create).toHaveBeenCalledWith(citizenUser, dto);
    expect(result).toEqual({ id: 'case-1', status: 'NEW' });
  });

  it('list delegates to service.list with user and query', async () => {
    const query = { page: 1, pageSize: 20 } as any;
    service.list.mockResolvedValue({ items: [], total: 0 });

    const result = await controller.list(volunteerUser, query);

    expect(service.list).toHaveBeenCalledWith(volunteerUser, query);
    expect(result).toEqual({ items: [], total: 0 });
  });

  it('findOne delegates to service.findOne with user and id', async () => {
    service.findOne.mockResolvedValue({ id: 'case-1' });

    const result = await controller.findOne(volunteerUser, 'case-1');

    expect(service.findOne).toHaveBeenCalledWith(volunteerUser, 'case-1');
    expect(result).toEqual({ id: 'case-1' });
  });

  it('claim delegates to service.claim with user and id', async () => {
    service.claim.mockResolvedValue({ id: 'case-1', status: 'IN_PROGRESS' });

    const result = await controller.claim(volunteerUser, 'case-1');

    expect(service.claim).toHaveBeenCalledWith(volunteerUser, 'case-1');
    expect(result).toEqual({ id: 'case-1', status: 'IN_PROGRESS' });
  });

  it('assign delegates to service.assign with user, id, and dto', async () => {
    const dto = { volunteerId: 'vol-2' } as any;
    service.assign.mockResolvedValue({ id: 'case-1', status: 'IN_PROGRESS' });

    const result = await controller.assign(supervisorUser, 'case-1', dto);

    expect(service.assign).toHaveBeenCalledWith(supervisorUser, 'case-1', dto);
    expect(result).toEqual({ id: 'case-1', status: 'IN_PROGRESS' });
  });

  it('release delegates to service.release with user and id', async () => {
    service.release.mockResolvedValue({ id: 'case-1', status: 'TRIAGED' });

    const result = await controller.release(volunteerUser, 'case-1');

    expect(service.release).toHaveBeenCalledWith(volunteerUser, 'case-1');
    expect(result).toEqual({ id: 'case-1', status: 'TRIAGED' });
  });

  it('transition delegates to service.transitionGeneric with user, id, and dto', async () => {
    const dto = { toStatus: 'TRIAGED', domain: 'housing' } as any;
    service.transitionGeneric.mockResolvedValue({ id: 'case-1', status: 'TRIAGED' });

    const result = await controller.transition(supervisorUser, 'case-1', dto);

    expect(service.transitionGeneric).toHaveBeenCalledWith(supervisorUser, 'case-1', dto);
    expect(result).toEqual({ id: 'case-1', status: 'TRIAGED' });
  });

  it('submitOutcome delegates to service.submitOutcome with user, id, and dto', async () => {
    const dto = { summary: 'Resolved via mediation' } as any;
    service.submitOutcome.mockResolvedValue({ id: 'case-1', status: 'RESOLVED' });

    const result = await controller.submitOutcome(volunteerUser, 'case-1', dto);

    expect(service.submitOutcome).toHaveBeenCalledWith(volunteerUser, 'case-1', dto);
    expect(result).toEqual({ id: 'case-1', status: 'RESOLVED' });
  });

  it('reopen delegates to service.reopen with user, id, and dto.reason', async () => {
    const dto = { reason: 'Citizen reported new information' };
    service.reopen.mockResolvedValue({ id: 'case-1', status: 'IN_PROGRESS' });

    const result = await controller.reopen(supervisorUser, 'case-1', dto);

    expect(service.reopen).toHaveBeenCalledWith(supervisorUser, 'case-1', dto.reason);
    expect(result).toEqual({ id: 'case-1', status: 'IN_PROGRESS' });
  });

  it('getAudit delegates to service.getAudit with user and id', async () => {
    service.getAudit.mockResolvedValue([{ fromStatus: null, toStatus: 'NEW' }]);

    const result = await controller.getAudit(supervisorUser, 'case-1');

    expect(service.getAudit).toHaveBeenCalledWith(supervisorUser, 'case-1');
    expect(result).toEqual([{ fromStatus: null, toStatus: 'NEW' }]);
  });

  it('getUrgentAlerts delegates to service.getUrgentAlerts with user', async () => {
    service.getUrgentAlerts.mockResolvedValue([{ id: 'case-1', urgency: 'high' }]);

    const result = await controller.getUrgentAlerts(supervisorUser);

    expect(service.getUrgentAlerts).toHaveBeenCalledWith(supervisorUser);
    expect(result).toEqual([{ id: 'case-1', urgency: 'high' }]);
  });

  it('getOutcomePrediction delegates to service.getOutcomePrediction with user and id', async () => {
    service.getOutcomePrediction.mockResolvedValue({ likelihood: 'high', rationale: '80% of 10 resolved tenancy cases in Cairo ended favourably.' });

    const result = await controller.getOutcomePrediction(volunteerUser, 'case-1');

    expect(service.getOutcomePrediction).toHaveBeenCalledWith(volunteerUser, 'case-1');
    expect(result).toEqual({ likelihood: 'high', rationale: '80% of 10 resolved tenancy cases in Cairo ended favourably.' });
  });

  it('getCityBottlenecks delegates to service.getCityCapacityBottlenecks with no args', async () => {
    service.getCityCapacityBottlenecks.mockResolvedValue([{ city: 'Cairo', assignedCases: 10, capacity: 10, utilisation: 100 }]);

    const result = await controller.getCityBottlenecks();

    expect(service.getCityCapacityBottlenecks).toHaveBeenCalledWith();
    expect(result).toEqual([{ city: 'Cairo', assignedCases: 10, capacity: 10, utilisation: 100 }]);
  });

  it('getAdminDashboardSummary delegates to service.getAdminDashboardSummary with no args', async () => {
    service.getAdminDashboardSummary.mockResolvedValue({
      totalActiveCases: 42,
      unassignedCases: 5,
      activeVolunteers: 12,
      totalUsers: 100,
    });

    const result = await controller.getAdminDashboardSummary();

    expect(service.getAdminDashboardSummary).toHaveBeenCalledWith();
    expect(result).toEqual({ totalActiveCases: 42, unassignedCases: 5, activeVolunteers: 12, totalUsers: 100 });
  });
});
