import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsService } from './appointments.service';
import { CasesService } from '../cases/cases.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('AppointmentsController', () => {
  let controller: AppointmentsController;
  let appointmentsService: {
    createAppointment: jest.Mock;
    getAppointmentsForCase: jest.Mock;
    getAppointmentById: jest.Mock;
    updateAppointment: jest.Mock;
    cancelAppointment: jest.Mock;
  };
  let casesService: { getCaseInScopeOrThrow: jest.Mock };

  const user: AuthenticatedUser = {
    userId: 'citizen-1',
    role: UserRole.citizen,
    scope: { cities: [], domains: [] },
  };

  beforeEach(async () => {
    appointmentsService = {
      createAppointment: jest.fn(),
      getAppointmentsForCase: jest.fn(),
      getAppointmentById: jest.fn(),
      updateAppointment: jest.fn(),
      cancelAppointment: jest.fn(),
    };
    casesService = { getCaseInScopeOrThrow: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppointmentsController],
      providers: [
        { provide: AppointmentsService, useValue: appointmentsService },
        { provide: CasesService, useValue: casesService },
      ],
    }).compile();

    controller = module.get(AppointmentsController);
  });

  describe('createAppointment', () => {
    it('verifies case scope then delegates to service.createAppointment', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      const dto = { volunteerId: 'vol-1', startsAt: '2026-08-01T10:00:00Z', durationMinutes: 30 };
      const created = { id: 'appt-1', ...dto };
      appointmentsService.createAppointment.mockResolvedValue(created);

      const result = await controller.createAppointment('case-1', dto as any, user);

      expect(casesService.getCaseInScopeOrThrow).toHaveBeenCalledWith(user, 'case-1');
      expect(appointmentsService.createAppointment).toHaveBeenCalledWith('case-1', user.userId, dto);
      expect(result).toEqual(created);
    });

    it('propagates rejection from getCaseInScopeOrThrow without calling createAppointment', async () => {
      casesService.getCaseInScopeOrThrow.mockRejectedValue(new NotFoundException());

      await expect(
        controller.createAppointment('case-1', {} as any, user),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(appointmentsService.createAppointment).not.toHaveBeenCalled();
    });
  });

  describe('getAppointments', () => {
    it('verifies case scope then delegates to service.getAppointmentsForCase', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      const rows = [{ id: 'appt-1' }];
      appointmentsService.getAppointmentsForCase.mockResolvedValue(rows);

      const result = await controller.getAppointments('case-1', user);

      expect(casesService.getCaseInScopeOrThrow).toHaveBeenCalledWith(user, 'case-1');
      expect(appointmentsService.getAppointmentsForCase).toHaveBeenCalledWith('case-1');
      expect(result).toEqual(rows);
    });
  });

  describe('updateAppointment', () => {
    it('updates when the appointment exists and belongs to the case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue({ id: 'appt-1', caseId: 'case-1' });
      const dto = { status: 'confirmed' };
      appointmentsService.updateAppointment.mockResolvedValue({ id: 'appt-1', ...dto });

      const result = await controller.updateAppointment('case-1', 'appt-1', dto as any, user);

      expect(appointmentsService.getAppointmentById).toHaveBeenCalledWith('appt-1');
      expect(appointmentsService.updateAppointment).toHaveBeenCalledWith('appt-1', dto);
      expect(result).toEqual({ id: 'appt-1', ...dto });
    });

    it('throws NotFoundException when the appointment does not exist', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue(null);

      await expect(
        controller.updateAppointment('case-1', 'appt-1', {} as any, user),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(appointmentsService.updateAppointment).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the appointment belongs to a different case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue({ id: 'appt-1', caseId: 'case-2' });

      await expect(
        controller.updateAppointment('case-1', 'appt-1', {} as any, user),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('cancelAppointment', () => {
    it('cancels when the appointment exists and belongs to the case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue({ id: 'appt-1', caseId: 'case-1' });
      appointmentsService.cancelAppointment.mockResolvedValue({ id: 'appt-1', status: 'cancelled' });

      const result = await controller.cancelAppointment('case-1', 'appt-1', user);

      expect(appointmentsService.cancelAppointment).toHaveBeenCalledWith('appt-1');
      expect(result).toEqual({ id: 'appt-1', status: 'cancelled' });
    });

    it('throws NotFoundException when the appointment does not exist', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue(null);

      await expect(
        controller.cancelAppointment('case-1', 'appt-1', user),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(appointmentsService.cancelAppointment).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the appointment belongs to a different case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      appointmentsService.getAppointmentById.mockResolvedValue({ id: 'appt-1', caseId: 'case-9' });

      await expect(
        controller.cancelAppointment('case-1', 'appt-1', user),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
