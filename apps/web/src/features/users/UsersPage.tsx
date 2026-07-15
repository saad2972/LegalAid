import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Users as UsersIcon, Copy } from 'lucide-react';
import { PageHeader, Card, Button, Modal, Input, Select, Checkbox, SkeletonList, Alert, EmptyState, toast } from '@/components/ui';
import { useCityOptions } from '@/api/useCities';
import { useAuthStore } from '@/stores/authStore';
import { getErrorEnvelope } from '@/utils/errors';
import {
  useUsersList,
  useInviteVolunteer,
  useCreateUser,
  useUpdateUser,
  useDeactivateUser,
} from './hooks/useUsers';
import type { UpdateUserBody } from './api/users';
import type { Role, User } from '@/types';

const ROLE_FILTER_OPTIONS = [
  { value: 'admin', label: 'Admins' },
  { value: 'supervisor', label: 'Supervisors' },
  { value: 'volunteer', label: 'Volunteers' },
];

const ROLE_LABEL: Record<Role, string> = {
  citizen: 'Citizen',
  volunteer: 'Volunteer',
  supervisor: 'Supervisor',
  admin: 'Admin',
};

const ROLE_BADGE_CLASS: Record<Role, string> = {
  citizen: 'bg-slate-100 text-slate-700',
  volunteer: 'bg-brand-primary-muted text-brand-primary',
  supervisor: 'bg-ai-bg text-ai-fg',
  admin: 'bg-warning-bg text-warning-fg',
};

const DOMAIN_OPTIONS = [
  { value: 'family', label: 'Family' },
  { value: 'tenancy', label: 'Tenancy' },
  { value: 'employment', label: 'Employment' },
  { value: 'immigration', label: 'Immigration' },
];
const CREATABLE_ROLE_OPTIONS = [
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'admin', label: 'Admin' },
];

interface EditUserModalProps {
  user: User;
  onClose: () => void;
}

// Note: the backend's PATCH /users/:id (UpdateUserDto) has no `role` field — a
// user's role cannot be changed after creation, only role-specific attributes
// (volunteer capacity/scope, supervisor scope) and activation status.
function EditUserModal({ user, onClose }: EditUserModalProps) {
  const CITY_OPTIONS = useCityOptions();
  const updateUser = useUpdateUser();
  const [assignedCity, setAssignedCity] = useState(user.assignedCity ?? '');
  const [assignedDomain, setAssignedDomain] = useState(user.assignedDomains?.[0] ?? '');
  const [maxActiveCases, setMaxActiveCases] = useState(user.maxActiveCases ?? 5);
  const [supervisedCity, setSupervisedCity] = useState(user.supervisedCities?.[0] ?? '');
  const [isActive, setIsActive] = useState(user.isActive ?? true);

  const errorEnvelope = getErrorEnvelope(updateUser.error);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const body: UpdateUserBody = { isActive };

    if (user.role === 'volunteer') {
      if (assignedCity) body.assignedCity = assignedCity;
      if (assignedDomain) body.assignedDomains = [assignedDomain];
      body.maxActiveCases = maxActiveCases;
    } else if (user.role === 'supervisor') {
      if (supervisedCity) body.supervisedCities = [supervisedCity];
    }

    updateUser.mutate({ userId: user.id, body }, { onSuccess: onClose });
  }

  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Edit ${user.name}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} loading={updateUser.isPending}>
            Save changes
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" aria-live="polite">
        {errorEnvelope && <Alert variant="danger" title={errorEnvelope.message} />}

        {user.role === 'volunteer' && (
          <>
            <Select
              label="Assigned city"
              placeholder="Select a city"
              options={CITY_OPTIONS}
              value={assignedCity}
              onChange={(event) => setAssignedCity(event.target.value)}
            />
            <Select
              label="Assigned domain"
              placeholder="Select a domain"
              options={DOMAIN_OPTIONS}
              value={assignedDomain}
              onChange={(event) => setAssignedDomain(event.target.value)}
            />
            <Input
              label="Max active cases"
              type="number"
              min={0}
              value={maxActiveCases}
              onChange={(event) => setMaxActiveCases(Number(event.target.value))}
            />
          </>
        )}

        {user.role === 'supervisor' && (
          <Select
            label="Supervised city"
            placeholder="Select a city"
            options={CITY_OPTIONS}
            value={supervisedCity}
            onChange={(event) => setSupervisedCity(event.target.value)}
          />
        )}

        <Checkbox label="Active" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
      </form>
    </Modal>
  );
}

export default function UsersPage() {
  const CITY_OPTIONS = useCityOptions();
  const currentUser = useAuthStore((state) => state.user);
  const [roleFilter, setRoleFilter] = useState<Role | ''>('');
  const { data, isLoading, isError, refetch } = useUsersList({ role: roleFilter || undefined });
  const inviteVolunteer = useInviteVolunteer();
  const createUser = useCreateUser();
  const deactivateUser = useDeactivateUser();

  const [search, setSearch] = useState('');

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'supervisor' | 'admin' | ''>('');
  const [newCity, setNewCity] = useState('');

  const [editTargetId, setEditTargetId] = useState<string | null>(null);
  const [deactivateTargetId, setDeactivateTargetId] = useState<string | null>(null);

  const allUsers = data?.items ?? [];
  const users = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return allUsers;
    return allUsers.filter(
      (u) => u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query),
    );
  }, [allUsers, search]);
  const editTarget = allUsers.find((u) => u.id === editTargetId) ?? null;
  const deactivateTarget = allUsers.find((u) => u.id === deactivateTargetId) ?? null;
  const createErrorEnvelope = getErrorEnvelope(createUser.error);
  const deactivateErrorEnvelope = getErrorEnvelope(deactivateUser.error);

  function handleInviteSubmit(event: FormEvent) {
    event.preventDefault();
    inviteVolunteer.mutate(
      { email, city },
      {
        onSuccess: (result) => {
          setInviteModalOpen(false);
          setInviteLink(`${window.location.origin}/invite/${result.token}`);
        },
      },
    );
  }

  function handleCreateSubmit(event: FormEvent) {
    event.preventDefault();
    if (!newRole) return;
    createUser.mutate(
      {
        name: newName,
        email: newEmail,
        password: newPassword,
        role: newRole,
        ...(newRole === 'supervisor' ? { supervisedCities: newCity ? [newCity] : undefined } : {}),
      },
      {
        onSuccess: () => {
          setCreateModalOpen(false);
          setNewName('');
          setNewEmail('');
          setNewPassword('');
          setNewRole('');
          setNewCity('');
        },
      },
    );
  }

  return (
    <div>
      <PageHeader title="User Management" description="Manage system access, assign roles, and provision supervisor accounts" />

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 flex-wrap">
          <Input
            aria-label="Search users by name or email"
            placeholder="Search by name or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-64"
          />
          <Select
            aria-label="Filter by role"
            placeholder="All roles"
            options={ROLE_FILTER_OPTIONS}
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value as Role | '')}
            className="w-40"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="secondary" onClick={() => setInviteModalOpen(true)}>
            Invite volunteer
          </Button>
          <Button className="bg-black text-white hover:bg-slate-800 active:bg-slate-900" onClick={() => setCreateModalOpen(true)}>
            Create Supervisor
          </Button>
        </div>
      </div>

      {isLoading && <SkeletonList rows={5} label="Loading users" />}
      {isError && <Alert variant="danger" title="Couldn't load users" onRetry={() => refetch()} />}

      {!isLoading && !isError && users.length === 0 && <EmptyState icon={UsersIcon} title="No users found" />}

      {!isLoading && users.length > 0 && (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">All platform users</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Name
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Email
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Role
                </th>
                <th scope="col" className="text-left px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  City
                </th>
                <th scope="col" className="text-right px-4 py-3 font-medium text-content-secondary uppercase text-xs tracking-wide">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isSelf = u.id === currentUser?.id;
                const city = u.assignedCity ?? u.supervisedCities?.[0] ?? '—';
                return (
                  <tr key={u.id} className="border-b border-border last:border-0 hover:bg-surface-hover transition-colors duration-fast">
                    <td className="px-4 py-3 text-content-body">
                      {u.name}
                      {u.isActive === false && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-content-body">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_BADGE_CLASS[u.role]}`}>
                        {ROLE_LABEL[u.role]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-content-body">{city}</td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" aria-label={`Edit ${u.name}`} onClick={() => setEditTargetId(u.id)}>
                        Edit
                      </Button>
                      {!isSelf && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Deactivate ${u.name}`}
                          onClick={() => setDeactivateTargetId(u.id)}
                        >
                          Deactivate
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
        title="Invite volunteer"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleInviteSubmit} loading={inviteVolunteer.isPending}>
              Send invite
            </Button>
          </>
        }
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4" aria-live="polite">
          <Input label="Email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <Select label="Assigned city" placeholder="Select a city" options={CITY_OPTIONS} value={city} onChange={(event) => setCity(event.target.value)} />
          <p className="text-xs text-content-secondary">The invite link expires after 72 hours.</p>
        </form>
      </Modal>

      <Modal
        open={inviteLink !== null}
        onOpenChange={(open) => !open && setInviteLink(null)}
        title="Invite link ready"
        description="Copy this link and send it to the volunteer directly — it can only be shown once."
        footer={
          <Button
            onClick={() => {
              setInviteLink(null);
              setEmail('');
              setCity('');
            }}
          >
            Done
          </Button>
        }
      >
        {inviteLink && (
          <div className="flex items-center gap-2">
            <Input readOnly value={inviteLink} aria-label="Invite registration link" className="flex-1 font-mono text-xs" />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Copy invite link"
              onClick={() => {
                navigator.clipboard.writeText(inviteLink);
                toast.success('Invite link copied.');
              }}
            >
              <Copy className="w-4 h-4" aria-hidden="true" />
              Copy
            </Button>
          </div>
        )}
      </Modal>

      <Modal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        title="Create supervisor or admin account"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateSubmit} loading={createUser.isPending} disabled={!newRole}>
              Create account
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4" aria-live="polite">
          {createErrorEnvelope && <Alert variant="danger" title={createErrorEnvelope.message} />}
          <Input label="Name" required value={newName} onChange={(event) => setNewName(event.target.value)} />
          <Input label="Email" type="email" required value={newEmail} onChange={(event) => setNewEmail(event.target.value)} />
          <Input
            label="Password"
            type="password"
            required
            helperText="At least 8 characters, including a letter and a digit."
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <Select
            label="Role"
            placeholder="Select a role"
            options={CREATABLE_ROLE_OPTIONS}
            value={newRole}
            onChange={(event) => setNewRole(event.target.value as 'supervisor' | 'admin')}
          />
          {newRole === 'supervisor' && (
            <Select label="Supervised city" placeholder="Select a city" options={CITY_OPTIONS} value={newCity} onChange={(event) => setNewCity(event.target.value)} />
          )}
        </form>
      </Modal>

      {editTarget && <EditUserModal user={editTarget} onClose={() => setEditTargetId(null)} />}

      <Modal
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => !open && setDeactivateTargetId(null)}
        title={deactivateTarget ? `Deactivate ${deactivateTarget.name}?` : 'Deactivate user?'}
        description="This account will be deactivated. Volunteers with active cases assigned cannot be deactivated until those cases are reassigned."
        disableEscapeAndOverlayClose
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeactivateTargetId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deactivateUser.isPending}
              onClick={() => {
                if (!deactivateTarget) return;
                deactivateUser.mutate(deactivateTarget.id, { onSuccess: () => setDeactivateTargetId(null) });
              }}
            >
              Deactivate
            </Button>
          </>
        }
      >
        {deactivateErrorEnvelope && <Alert variant="danger" title={deactivateErrorEnvelope.message} />}
      </Modal>
    </div>
  );
}
