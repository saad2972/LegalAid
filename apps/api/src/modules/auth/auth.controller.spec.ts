import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService, AuthResult } from './auth.service';
import { UserRole } from '@legalaid/shared';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: {
    registerCitizen: jest.Mock;
    registerVolunteerFromInvite: jest.Mock;
    login: jest.Mock;
    refresh: jest.Mock;
    logout: jest.Mock;
  };
  let configService: { get: jest.Mock };

  const authResult: AuthResult = {
    accessToken: 'access-token-123',
    refreshToken: 'refresh-token-456',
    user: { id: 'u1', email: 'citizen@example.com', role: UserRole.citizen, name: 'Jane Citizen' },
  };

  function mockResponse(): Response {
    return {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;
  }

  function mockRequest(cookies: Record<string, string> = {}): Request {
    return { cookies } as unknown as Request;
  }

  beforeEach(async () => {
    authService = {
      registerCitizen: jest.fn(),
      registerVolunteerFromInvite: jest.fn(),
      login: jest.fn(),
      refresh: jest.fn(),
      logout: jest.fn(),
    };
    configService = { get: jest.fn().mockReturnValue('development') };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    controller = module.get(AuthController);
  });

  describe('register', () => {
    it('registers a citizen, sets the refresh cookie, and returns the session payload', async () => {
      authService.registerCitizen.mockResolvedValue(authResult);
      const dto = { email: 'citizen@example.com', password: 'Passw0rd!', name: 'Jane Citizen' } as any;
      const res = mockResponse();

      const result = await controller.register(dto, res);

      expect(authService.registerCitizen).toHaveBeenCalledWith(dto);
      expect(res.cookie).toHaveBeenCalledWith(
        'refreshToken',
        authResult.refreshToken,
        expect.objectContaining({ httpOnly: true, path: '/api/v1/auth' }),
      );
      expect(result).toEqual({ accessToken: authResult.accessToken, user: authResult.user });
    });

    it('marks the cookie secure in production', async () => {
      configService.get.mockReturnValue('production');
      authService.registerCitizen.mockResolvedValue(authResult);
      const res = mockResponse();

      await controller.register({} as any, res);

      expect(res.cookie).toHaveBeenCalledWith(
        'refreshToken',
        authResult.refreshToken,
        expect.objectContaining({ secure: true }),
      );
    });
  });

  describe('registerInvite', () => {
    it('registers a volunteer from an invite token and returns the session payload', async () => {
      authService.registerVolunteerFromInvite.mockResolvedValue(authResult);
      const dto = { token: 'invite-token', password: 'Passw0rd!', name: 'Vol Unteer' } as any;
      const res = mockResponse();

      const result = await controller.registerInvite(dto, res);

      expect(authService.registerVolunteerFromInvite).toHaveBeenCalledWith(dto);
      expect(res.cookie).toHaveBeenCalled();
      expect(result).toEqual({ accessToken: authResult.accessToken, user: authResult.user });
    });
  });

  describe('login', () => {
    it('logs in, sets the refresh cookie, and returns the session payload', async () => {
      authService.login.mockResolvedValue(authResult);
      const dto = { email: 'citizen@example.com', password: 'Passw0rd!' } as any;
      const res = mockResponse();

      const result = await controller.login(dto, res);

      expect(authService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual({ accessToken: authResult.accessToken, user: authResult.user });
    });
  });

  describe('refresh', () => {
    it('rotates the refresh token when the cookie is present', async () => {
      authService.refresh.mockResolvedValue(authResult);
      const req = mockRequest({ refreshToken: 'raw-refresh-token' });
      const res = mockResponse();

      const result = await controller.refresh(req, res);

      expect(authService.refresh).toHaveBeenCalledWith('raw-refresh-token');
      expect(res.cookie).toHaveBeenCalled();
      expect(result).toEqual({ accessToken: authResult.accessToken, user: authResult.user });
    });

    it('throws UnauthorizedException when no refresh cookie is present', async () => {
      const req = mockRequest({});
      const res = mockResponse();

      await expect(controller.refresh(req, res)).rejects.toThrow(UnauthorizedException);
      expect(authService.refresh).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('revokes the refresh token and clears the cookie', async () => {
      authService.logout.mockResolvedValue(undefined);
      const req = mockRequest({ refreshToken: 'raw-refresh-token' });
      const res = mockResponse();

      const result = await controller.logout(req, res);

      expect(authService.logout).toHaveBeenCalledWith('raw-refresh-token');
      expect(res.clearCookie).toHaveBeenCalledWith('refreshToken', expect.objectContaining({ httpOnly: true }));
      expect(result).toEqual({ success: true });
    });

    it('still succeeds and clears the cookie when there is no refresh cookie', async () => {
      authService.logout.mockResolvedValue(undefined);
      const req = mockRequest({});
      const res = mockResponse();

      const result = await controller.logout(req, res);

      expect(authService.logout).toHaveBeenCalledWith(undefined);
      expect(res.clearCookie).toHaveBeenCalled();
      expect(result).toEqual({ success: true });
    });
  });
});
