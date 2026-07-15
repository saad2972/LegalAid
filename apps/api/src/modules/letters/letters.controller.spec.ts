import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UserRole } from '@legalaid/shared';
import { LettersController } from './letters.controller';
import { LettersService } from './letters.service';
import { CasesService } from '../cases/cases.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('LettersController', () => {
  let controller: LettersController;
  let lettersService: {
    createLetter: jest.Mock;
    getLetterById: jest.Mock;
    getLettersForCase: jest.Mock;
    updateLetter: jest.Mock;
    approveLetter: jest.Mock;
    deleteLetter: jest.Mock;
  };
  let casesService: { getCaseInScopeOrThrow: jest.Mock };

  const volunteer: AuthenticatedUser = {
    userId: 'vol-1',
    role: UserRole.volunteer,
    scope: { cities: [], domains: [] },
  };
  const citizen: AuthenticatedUser = {
    userId: 'citizen-1',
    role: UserRole.citizen,
    scope: { cities: [], domains: [] },
  };

  beforeEach(async () => {
    lettersService = {
      createLetter: jest.fn(),
      getLetterById: jest.fn(),
      getLettersForCase: jest.fn(),
      updateLetter: jest.fn(),
      approveLetter: jest.fn(),
      deleteLetter: jest.fn(),
    };
    casesService = { getCaseInScopeOrThrow: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [LettersController],
      providers: [
        { provide: LettersService, useValue: lettersService },
        { provide: CasesService, useValue: casesService },
      ],
    }).compile();

    controller = module.get(LettersController);
  });

  describe('createLetter', () => {
    it('creates a letter when the actor is the assigned volunteer', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      const dto = { useAi: true };
      const created = { id: 'letter-1' };
      lettersService.createLetter.mockResolvedValue(created);

      const result = await controller.createLetter('case-1', dto as any, volunteer);

      expect(casesService.getCaseInScopeOrThrow).toHaveBeenCalledWith(volunteer, 'case-1');
      expect(lettersService.createLetter).toHaveBeenCalledWith('case-1', volunteer.userId, dto);
      expect(result).toEqual(created);
    });

    it('throws NotFoundException when the actor is not a volunteer', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });

      await expect(
        controller.createLetter('case-1', {} as any, citizen),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(lettersService.createLetter).not.toHaveBeenCalled();
    });
  });

  describe('getLetters', () => {
    it('returns all letters as-is for non-citizen roles', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      const letters = [{ id: 'l1', status: 'draft' }, { id: 'l2', status: 'sent' }];
      lettersService.getLettersForCase.mockResolvedValue(letters);

      const result = await controller.getLetters('case-1', volunteer);

      expect(lettersService.getLettersForCase).toHaveBeenCalledWith('case-1');
      expect(result).toEqual(letters);
    });

    it('filters out draft letters for citizens', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      const letters = [{ id: 'l1', status: 'draft' }, { id: 'l2', status: 'sent' }];
      lettersService.getLettersForCase.mockResolvedValue(letters);

      const result = await controller.getLetters('case-1', citizen);

      expect(result).toEqual([{ id: 'l2', status: 'sent' }]);
    });
  });

  describe('updateLetter', () => {
    it('updates when the letter exists and belongs to the case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'case-1' });
      const dto = { notes: 'updated' };
      lettersService.updateLetter.mockResolvedValue({ id: 'letter-1', ...dto });

      const result = await controller.updateLetter('case-1', 'letter-1', dto as any, volunteer);

      expect(lettersService.updateLetter).toHaveBeenCalledWith('letter-1', volunteer.userId, dto);
      expect(result).toEqual({ id: 'letter-1', ...dto });
    });

    it('throws NotFoundException when the letter does not exist', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue(null);

      await expect(
        controller.updateLetter('case-1', 'letter-1', {} as any, volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(lettersService.updateLetter).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the letter belongs to a different case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'case-2' });

      await expect(
        controller.updateLetter('case-1', 'letter-1', {} as any, volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('approveLetter', () => {
    it('approves when the letter exists and belongs to the case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'case-1' });
      lettersService.approveLetter.mockResolvedValue({ id: 'letter-1', status: 'sent' });

      const result = await controller.approveLetter('case-1', 'letter-1', volunteer);

      expect(lettersService.approveLetter).toHaveBeenCalledWith('letter-1', volunteer.userId);
      expect(result).toEqual({ id: 'letter-1', status: 'sent' });
    });

    it('throws NotFoundException when the letter does not exist', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue(null);

      await expect(
        controller.approveLetter('case-1', 'letter-1', volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(lettersService.approveLetter).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the letter belongs to a different case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'other-case' });

      await expect(
        controller.approveLetter('case-1', 'letter-1', volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteLetter', () => {
    it('deletes when the letter exists and belongs to the case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'case-1' });
      lettersService.deleteLetter.mockResolvedValue({ id: 'letter-1' });

      const result = await controller.deleteLetter('case-1', 'letter-1', volunteer);

      expect(lettersService.deleteLetter).toHaveBeenCalledWith('letter-1', volunteer.userId);
      expect(result).toEqual({ id: 'letter-1' });
    });

    it('throws NotFoundException when the letter does not exist', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue(null);

      await expect(
        controller.deleteLetter('case-1', 'letter-1', volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(lettersService.deleteLetter).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the letter belongs to a different case', async () => {
      casesService.getCaseInScopeOrThrow.mockResolvedValue({ id: 'case-1' });
      lettersService.getLetterById.mockResolvedValue({ id: 'letter-1', caseId: 'other-case' });

      await expect(
        controller.deleteLetter('case-1', 'letter-1', volunteer),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
