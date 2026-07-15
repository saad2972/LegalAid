import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@legalaid/shared';
import type { Request, Response } from 'express';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';

describe('DocumentsController', () => {
  let controller: DocumentsController;
  let service: { upload: jest.Mock; listForCase: jest.Mock; download: jest.Mock; delete: jest.Mock };

  const citizenUser: AuthenticatedUser = { userId: 'cit-1', role: UserRole.citizen, scope: { cities: [], domains: [] } };

  function mockFile(overrides: Partial<Express.Multer.File> = {}): Express.Multer.File {
    return {
      buffer: Buffer.from('file contents'),
      size: 13,
      originalname: 'evidence.pdf',
      fieldname: 'file',
      mimetype: 'application/pdf',
      encoding: '7bit',
      ...overrides,
    } as Express.Multer.File;
  }

  function mockResponse(): Response {
    return {
      setHeader: jest.fn(),
      send: jest.fn(),
    } as unknown as Response;
  }

  function mockRequest(ip = '127.0.0.1'): Request {
    return { ip } as unknown as Request;
  }

  beforeEach(async () => {
    service = {
      upload: jest.fn(),
      listForCase: jest.fn(),
      download: jest.fn(),
      delete: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DocumentsController],
      providers: [{ provide: DocumentsService, useValue: service }],
    }).compile();

    controller = module.get(DocumentsController);
  });

  it('upload delegates to service.upload with user, caseId, extracted file fields, and dto', async () => {
    const file = mockFile();
    const dto = { label: 'ID card' } as any;
    service.upload.mockResolvedValue({ id: 'doc-1', filename: 'evidence.pdf' });

    const result = await controller.upload(citizenUser, 'case-1', file, dto);

    expect(service.upload).toHaveBeenCalledWith(
      citizenUser,
      'case-1',
      { buffer: file.buffer, size: file.size, originalName: file.originalname },
      dto,
    );
    expect(result).toEqual({ id: 'doc-1', filename: 'evidence.pdf' });
  });

  it('list delegates to service.listForCase with user and caseId', async () => {
    service.listForCase.mockResolvedValue([{ id: 'doc-1' }]);

    const result = await controller.list(citizenUser, 'case-1');

    expect(service.listForCase).toHaveBeenCalledWith(citizenUser, 'case-1');
    expect(result).toEqual([{ id: 'doc-1' }]);
  });

  it('download streams the buffer and sets the correct headers', async () => {
    service.download.mockResolvedValue({
      buffer: Buffer.from('pdf-bytes'),
      filename: 'evidence file.pdf',
      mimeType: 'application/pdf',
    });
    const req = mockRequest('10.0.0.5');
    const res = mockResponse();

    await controller.download(citizenUser, 'doc-1', req, res);

    expect(service.download).toHaveBeenCalledWith(citizenUser, 'doc-1', '10.0.0.5');
    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'application/pdf');
    expect(res.setHeader).toHaveBeenCalledWith(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent('evidence file.pdf')}"`,
    );
    expect(res.send).toHaveBeenCalledWith(Buffer.from('pdf-bytes'));
  });

  it('delete calls service.delete with user and id and returns nothing', async () => {
    service.delete.mockResolvedValue(undefined);

    const result = await controller.delete(citizenUser, 'doc-1');

    expect(service.delete).toHaveBeenCalledWith(citizenUser, 'doc-1');
    expect(result).toBeUndefined();
  });
});
