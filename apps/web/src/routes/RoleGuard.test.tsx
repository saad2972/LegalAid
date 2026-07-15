import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RoleGuard } from './RoleGuard';
import { useAuthStore } from '@/stores/authStore';
import { Role } from '@/types';

function renderGuard(allowedRoles: Role[], initialPath = '/cases/new') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route
          path="*"
          element={
            <RoleGuard allowedRoles={allowedRoles}>
              <div>Protected content</div>
            </RoleGuard>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('RoleGuard', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('redirects unauthenticated users to /login', async () => {
    renderGuard([Role.CITIZEN]);

    await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument());
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  it('renders the Not Found page when the authenticated role is not allowed', async () => {
    useAuthStore.getState().setSession(
      { id: 'u-vol-1', name: 'James Okafor', email: 'james@volunteer.test', role: Role.VOLUNTEER },
      'token-abc',
    );

    renderGuard([Role.ADMIN]);

    await waitFor(() => expect(screen.getByText('Not found.')).toBeInTheDocument());
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  it('renders the protected content when the role is allowed', async () => {
    useAuthStore.getState().setSession(
      { id: 'u-citizen-1', name: 'Sarah Chen', email: 'sarah@citizen.test', role: Role.CITIZEN },
      'token-abc',
    );

    renderGuard([Role.CITIZEN]);

    await waitFor(() => expect(screen.getByText('Protected content')).toBeInTheDocument());
  });
});
