import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { Spinner } from '@/components/ui';
import { AppShell } from '@/components/layout/AppShell';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { RoleGuard } from './RoleGuard';
import { Role } from '@/types';

const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'));
const ResetPasswordRequestPage = lazy(() => import('@/features/auth/ResetPasswordRequestPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const InviteAcceptPage = lazy(() => import('@/features/auth/InviteAcceptPage'));
const NotFoundPage = lazy(() => import('@/features/auth/NotFoundPage'));
const DashboardPage = lazy(() => import('@/features/cases/DashboardPage'));
const NewCasePage = lazy(() => import('@/features/cases/NewCasePage'));
const CaseWorkspacePage = lazy(() => import('@/features/cases/CaseWorkspacePage'));
const CasesListPage = lazy(() => import('@/features/cases/CasesListPage'));
const CitizenCasesPage = lazy(() => import('@/features/cases/CitizenCasesPage'));
const UsersPage = lazy(() => import('@/features/users/UsersPage'));
const VolunteersPage = lazy(() => import('@/features/volunteers/VolunteersPage'));
const AvailabilityPage = lazy(() => import('@/features/availability/AvailabilityPage'));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage'));
const NotificationCentrePage = lazy(() => import('@/features/notifications/NotificationCentrePage'));
const HomePage = lazy(() => import('@/features/marketing/HomePage'));
const AboutPage = lazy(() => import('@/features/marketing/AboutPage'));
const VolunteerHubPage = lazy(() => import('@/features/marketing/VolunteerHubPage'));
const ResourcesPage = lazy(() => import('@/features/marketing/ResourcesPage'));
const CrisisPage = lazy(() => import('@/features/marketing/CrisisPage'));
const VolunteerApplicationPage = lazy(() => import('@/features/applications/VolunteerApplicationPage'));
const ApplicationsQueuePage = lazy(() => import('@/features/applications/ApplicationsQueuePage'));

const ALL_ROLES = [Role.CITIZEN, Role.VOLUNTEER, Role.SUPERVISOR, Role.ADMIN];

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size="lg" label="Loading" />
    </div>
  );
}

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>;
}

export const router = createBrowserRouter([
  { path: '/login', element: withSuspense(<LoginPage />) },
  { path: '/register', element: withSuspense(<RegisterPage />) },
  { path: '/register-volunteer', element: withSuspense(<VolunteerApplicationPage />) },
  { path: '/reset-password', element: withSuspense(<ResetPasswordRequestPage />) },
  { path: '/reset-password/confirm', element: withSuspense(<ResetPasswordPage />) },
  { path: '/invite/:token', element: withSuspense(<InviteAcceptPage />) },
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: withSuspense(<HomePage />) },
      { path: '/about', element: withSuspense(<AboutPage />) },
      { path: '/volunteer', element: withSuspense(<VolunteerHubPage />) },
      { path: '/resources', element: withSuspense(<ResourcesPage />) },
      { path: '/crisis', element: withSuspense(<CrisisPage />) },
    ],
  },
  {
    id: 'app-shell',
    element: (
      <RoleGuard allowedRoles={ALL_ROLES}>
        <AppShell />
      </RoleGuard>
    ),
    children: [
      { path: 'dashboard', element: withSuspense(<DashboardPage />) },
      {
        path: 'cases/new',
        element: (
          <RoleGuard allowedRoles={[Role.CITIZEN]}>{withSuspense(<NewCasePage />)}</RoleGuard>
        ),
      },
      { path: 'cases', element: withSuspense(<CasesListPage />) },
      { path: 'cases/:id', element: withSuspense(<CaseWorkspacePage />) },
      {
        path: 'citizen-cases',
        element: <RoleGuard allowedRoles={[Role.VOLUNTEER]}>{withSuspense(<CitizenCasesPage />)}</RoleGuard>,
      },
      {
        path: 'availability',
        element: <RoleGuard allowedRoles={[Role.VOLUNTEER]}>{withSuspense(<AvailabilityPage />)}</RoleGuard>,
      },
      {
        path: 'users',
        element: <RoleGuard allowedRoles={[Role.ADMIN]}>{withSuspense(<UsersPage />)}</RoleGuard>,
      },
      {
        path: 'volunteers',
        element: <RoleGuard allowedRoles={[Role.SUPERVISOR, Role.ADMIN]}>{withSuspense(<VolunteersPage />)}</RoleGuard>,
      },
      {
        path: 'applications',
        element: (
          <RoleGuard allowedRoles={[Role.SUPERVISOR, Role.ADMIN]}>{withSuspense(<ApplicationsQueuePage />)}</RoleGuard>
        ),
      },
      {
        path: 'reports',
        element: <RoleGuard allowedRoles={[Role.ADMIN, Role.SUPERVISOR]}>{withSuspense(<ReportsPage />)}</RoleGuard>,
      },
      { path: 'notifications', element: withSuspense(<NotificationCentrePage />) },
    ],
  },
  { path: '*', element: withSuspense(<NotFoundPage />) },
]);
