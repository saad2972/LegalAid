import { http, HttpResponse } from 'msw';
import { fixtures } from './fixtures';
import type {
  User,
  Case,
  CaseStatus,
  Message,
  CaseDocument,
  Appointment,
  Letter,
  AppNotification,
  VolunteerApplication,
} from '@/types';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(/\/$/, '');
function url(path: string): string {
  return `${API_BASE}${path}`;
}

// In-memory mutable copies so mutations persist for the session.
const db = {
  users: Object.values(fixtures.users) as User[],
  cases: fixtures.cases.map((c) => ({ ...c })) as Case[],
  messages: fixtures.messages.map((m) => ({ ...m })) as Message[],
  documents: fixtures.documents.map((d) => ({ ...d })) as CaseDocument[],
  appointments: fixtures.appointments.map((a) => ({ ...a })) as Appointment[],
  letters: fixtures.letters.map((l) => ({ ...l })) as Letter[],
  notifications: fixtures.notifications.map((n) => ({ ...n })) as AppNotification[],
  volunteerApplications: fixtures.volunteerApplications.map((a) => ({ ...a })) as VolunteerApplication[],
};

let idCounter = 1000;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${idCounter}`;
}

function userByEmail(email: string): User {
  if (email.endsWith('@volunteer.test')) return fixtures.users.volunteer;
  if (email.endsWith('@supervisor.test')) return fixtures.users.supervisor;
  if (email.endsWith('@admin.test')) return fixtures.users.admin;
  return fixtures.users.citizen;
}

function fakeAccessToken(user: User): string {
  return `mock-access-token.${user.role}.${user.id}`;
}

function findCase(id: string): Case | undefined {
  return db.cases.find((c) => c.id === id);
}

export const handlers = [
  // ---- Auth ----
  http.post(url('/auth/login'), async ({ request }) => {
    const body = (await request.json()) as { email: string };
    const user = userByEmail(body.email);
    return HttpResponse.json({ accessToken: fakeAccessToken(user), user });
  }),

  http.post(url('/auth/register'), async () => {
    const user = fixtures.users.citizen;
    return HttpResponse.json({ accessToken: fakeAccessToken(user), user }, { status: 201 });
  }),

  http.post(url('/auth/logout'), () => new HttpResponse(null, { status: 200 })),

  http.post(url('/auth/refresh'), ({ cookies }) => {
    if (cookies.legalaid_refresh) {
      const user = fixtures.users.citizen;
      return HttpResponse.json({ accessToken: fakeAccessToken(user), user });
    }
    return HttpResponse.json({ code: 'TOKEN_INVALID', message: 'No refresh token present' }, { status: 401 });
  }),

  http.post(url('/auth/reset-request'), () => new HttpResponse(null, { status: 200 })),
  http.post(url('/auth/reset-confirm'), () => new HttpResponse(null, { status: 200 })),

  http.get(url('/auth/invite/:token'), () =>
    HttpResponse.json({
      email: 'new.volunteer@example.test',
      domains: ['family', 'tenancy'],
      city: 'City A',
      expiresAt: '2026-07-20T00:00:00.000Z',
    }),
  ),

  http.post(url('/auth/invite/accept'), async () => {
    const user = fixtures.users.volunteer;
    return HttpResponse.json({ accessToken: fakeAccessToken(user), user });
  }),

  // ---- Users ----
  http.get(url('/users/me'), () => HttpResponse.json(fixtures.users.citizen)),

  http.patch(url('/users/me'), async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({ ...fixtures.users.citizen, ...(body as object) });
  }),

  http.get(url('/users'), () => HttpResponse.json({ items: db.users })),

  http.post(url('/users/invites'), () =>
    HttpResponse.json({ token: 'mock-invite-token-' + idCounter }, { status: 201 }),
  ),

  http.put(url('/users/:id/capacity'), async ({ request, params }) => {
    const body = (await request.json()) as { maxActiveCases: number };
    return HttpResponse.json({ id: params.id, maxActiveCases: body.maxActiveCases });
  }),

  // ---- Cases ----
  http.post(url('/cases'), async ({ request }) => {
    const body = (await request.json()) as { title: string; description: string; domain: string; city: string };
    const now = '2026-07-13T12:00:00.000Z';
    const newCase: Case = {
      id: nextId('case'),
      title: body.title,
      description: body.description,
      status: 'NEW',
      domain: (body.domain as Case['domain']) ?? 'other',
      urgency: 'medium',
      city: body.city,
      citizenName: fixtures.users.citizen.name,
      stateHistory: [{ id: nextId('hist'), status: 'NEW', actorName: fixtures.users.citizen.name, timestamp: now, reason: 'Case submitted' }],
      createdAt: now,
      updatedAt: now,
      version: 1,
    };
    db.cases.unshift(newCase);
    return HttpResponse.json(newCase, { status: 201 });
  }),

  http.get(url('/cases'), ({ request }) => {
    const params = new URL(request.url).searchParams;
    let results = db.cases;

    const filter = params.get('filter');
    if (filter === 'needs_triage') {
      results = results.filter((c) => c.status === 'NEW' || c.classification?.status === 'needs_review');
    } else if (filter === 'pending_outcome') {
      results = results.filter((c) => c.status === 'IN_PROGRESS');
    }

    const status = params.get('status');
    if (status) results = results.filter((c) => c.status === status);

    return HttpResponse.json({ items: results, total: results.length });
  }),

  http.get(url('/cases/:id'), ({ params }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/claim'), ({ params }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    found.status = 'ASSIGNED';
    found.assignedVolunteerName = fixtures.users.volunteer.name;
    found.assignedVolunteerId = fixtures.users.volunteer.id;
    found.version += 1;
    found.updatedAt = '2026-07-13T12:00:00.000Z';
    found.stateHistory.push({ id: nextId('hist'), status: 'ASSIGNED', actorName: fixtures.users.volunteer.name, timestamp: found.updatedAt, reason: 'Claimed from queue' });
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/assign'), async ({ params, request }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    const body = (await request.json()) as { volunteerId: string; volunteerName?: string };
    found.status = 'ASSIGNED';
    found.assignedVolunteerId = body.volunteerId;
    found.assignedVolunteerName = body.volunteerName ?? fixtures.users.volunteer.name;
    found.version += 1;
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/release'), ({ params }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    found.status = 'TRIAGED';
    found.assignedVolunteerName = undefined;
    found.assignedVolunteerId = undefined;
    found.version += 1;
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/transition'), async ({ params, request }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    const body = (await request.json()) as { toState: CaseStatus; reason?: string };
    found.status = body.toState;
    found.version += 1;
    found.stateHistory.push({ id: nextId('hist'), status: body.toState, actorName: 'Current user', timestamp: '2026-07-13T12:00:00.000Z', reason: body.reason });
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/outcome'), async ({ params, request }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    await request.json();
    found.version += 1;
    return HttpResponse.json(found);
  }),

  http.post(url('/cases/:id/outcome/confirm'), ({ params }) => {
    const found = findCase(String(params.id));
    if (!found) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Case not found' }, { status: 404 });
    found.status = 'RESOLVED';
    found.version += 1;
    return HttpResponse.json(found);
  }),

  http.get(url('/cases/:id/audit'), ({ params }) => {
    const found = findCase(String(params.id));
    return HttpResponse.json({ items: found?.stateHistory ?? [] });
  }),

  // ---- Messages ----
  http.get(url('/cases/:id/messages'), ({ params }) => {
    const items = db.messages.filter((m) => m.caseId === params.id);
    return HttpResponse.json({ items });
  }),

  http.get(url('/cases/:id/messages/since'), ({ params, request }) => {
    const since = new URL(request.url).searchParams.get('ts');
    const items = db.messages.filter((m) => m.caseId === params.id && (!since || m.createdAt > since));
    return HttpResponse.json({ items });
  }),

  http.post(url('/cases/:id/messages'), async ({ params, request }) => {
    const body = (await request.json()) as { body: string; isInternal: boolean };
    const message: Message = {
      id: nextId('msg'),
      caseId: String(params.id),
      authorUserId: fixtures.users.volunteer.id,
      authorName: fixtures.users.volunteer.name,
      body: body.body,
      isInternal: body.isInternal,
      createdAt: '2026-07-13T12:00:00.000Z',
    };
    db.messages.push(message);
    return HttpResponse.json(message, { status: 201 });
  }),

  // ---- Documents ----
  // Field names/shapes and routes mirror the real backend exactly (see
  // apps/api/src/modules/documents/documents.controller.ts) so these mocks
  // don't drift from the contract the real API actually serves.
  http.post(url('/cases/:id/documents'), async ({ params }) => {
    const document: CaseDocument = {
      id: nextId('doc'),
      caseId: String(params.id),
      uploaderUserId: fixtures.users.citizen.id,
      filenameOriginal: 'uploaded-file.pdf',
      docType: 'other',
      createdAt: '2026-07-13T12:00:00.000Z',
      extractionStatus: 'pending',
      aiSummary: null,
      sizeBytes: 100_000,
      mimeType: 'application/pdf',
    };
    db.documents.push(document);
    return HttpResponse.json(document, { status: 201 });
  }),

  http.get(url('/cases/:id/documents'), ({ params }) => {
    return HttpResponse.json(db.documents.filter((d) => d.caseId === params.id));
  }),

  // Real backend streams raw bytes with a file Content-Type, not JSON — the
  // frontend fetches this as a blob, so the mock returns an (empty) PDF body
  // with matching headers rather than a { url } envelope.
  http.get(
    url('/documents/:id/download'),
    () =>
      new HttpResponse(new Blob(['%PDF-1.4 fixture'], { type: 'application/pdf' }), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="fixture-doc.pdf"',
        },
      }),
  ),

  http.delete(url('/documents/:id'), ({ params }) => {
    db.documents = db.documents.filter((d) => d.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  // ---- Appointments ----
  // Routes are nested under /cases/:caseId/appointments/:appointmentId and
  // field names mirror AppointmentDto, matching
  // apps/api/src/modules/appointments/appointments.controller.ts exactly.
  http.post(url('/cases/:id/appointments'), async ({ params, request }) => {
    const body = (await request.json()) as { volunteerId: string; startsAt: string; durationMinutes: number; notes?: string };
    const startsAt = new Date(body.startsAt);
    const appointment: Appointment = {
      id: nextId('appt'),
      caseId: String(params.id),
      volunteerId: body.volunteerId,
      citizenId: fixtures.users.citizen.id,
      startsAt: body.startsAt,
      endsAt: new Date(startsAt.getTime() + body.durationMinutes * 60_000).toISOString(),
      durationMinutes: body.durationMinutes,
      status: 'pending',
      notes: body.notes ?? null,
      createdAt: new Date().toISOString(),
    };
    db.appointments.push(appointment);
    return HttpResponse.json(appointment, { status: 201 });
  }),

  http.get(url('/cases/:id/appointments'), ({ params }) => {
    return HttpResponse.json(db.appointments.filter((a) => a.caseId === params.id));
  }),

  http.patch(url('/cases/:caseId/appointments/:appointmentId'), async ({ params, request }) => {
    const body = await request.json();
    const appointment = db.appointments.find((a) => a.id === params.appointmentId && a.caseId === params.caseId);
    if (!appointment) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Appointment not found' }, { status: 404 });
    Object.assign(appointment, body);
    return HttpResponse.json(appointment);
  }),

  http.delete(url('/cases/:caseId/appointments/:appointmentId'), ({ params }) => {
    const appointment = db.appointments.find((a) => a.id === params.appointmentId && a.caseId === params.caseId);
    if (!appointment) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Appointment not found' }, { status: 404 });
    appointment.status = 'cancelled';
    return HttpResponse.json(appointment);
  }),

  // ---- Letters ----
  http.post(url('/cases/:id/letters'), async ({ params, request }) => {
    const body = (await request.json()) as { useAi?: boolean };
    const letter: Letter = {
      id: nextId('letter'),
      caseId: String(params.id),
      status: 'draft',
      aiGenerated: Boolean(body.useAi),
      aiModel: body.useAi ? 'claude-haiku-4-5' : undefined,
      aiPromptVersion: body.useAi ? '3' : undefined,
      sections: [
        { key: 'introduction', heading: 'Introduction', content: body.useAi ? 'AI-drafted introduction based on the case details.' : '' },
        { key: 'background', heading: 'Background', content: body.useAi ? 'AI-drafted background summary.' : '' },
        { key: 'legal_position', heading: 'Legal Position', content: body.useAi ? 'AI-drafted legal position summary.' : '' },
        { key: 'recommended_action', heading: 'Recommended Action', content: body.useAi ? 'AI-drafted recommended action.' : '' },
        { key: 'next_steps', heading: 'Next Steps', content: body.useAi ? 'AI-drafted next steps.' : '' },
        {
          key: 'disclaimer',
          heading: 'Disclaimer',
          readOnly: true,
          content: 'This letter is provided by a volunteer through LegalAid and does not constitute formal legal representation.',
        },
      ],
    };
    db.letters.push(letter);
    return HttpResponse.json(letter, { status: 201 });
  }),

  http.get(url('/cases/:id/letters'), ({ params }) => {
    const items = db.letters.filter((l) => l.caseId === params.id);
    return HttpResponse.json({ items });
  }),

  http.patch(url('/letters/:id'), async ({ params, request }) => {
    const body = (await request.json()) as { sections?: Letter['sections'] };
    const letter = db.letters.find((l) => l.id === params.id);
    if (!letter) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Letter not found' }, { status: 404 });
    if (letter.status === 'sent') {
      return HttpResponse.json({ code: 'LETTER_IMMUTABLE', message: 'This letter has already been sent.' }, { status: 409 });
    }
    if (body.sections) letter.sections = body.sections;
    return HttpResponse.json(letter);
  }),

  http.post(url('/letters/:id/approve'), ({ params }) => {
    const letter = db.letters.find((l) => l.id === params.id);
    if (!letter) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Letter not found' }, { status: 404 });
    letter.status = 'sent';
    letter.approvedAt = '2026-07-13T12:00:00.000Z';
    letter.approvedByName = fixtures.users.volunteer.name;
    return HttpResponse.json(letter);
  }),

  // ---- Notifications ----
  http.get(url('/notifications'), () => {
    const unreadCount = db.notifications.filter((n) => n.unread).length;
    return HttpResponse.json({ items: db.notifications, unreadCount });
  }),

  http.get(url('/notifications/since'), ({ request }) => {
    const since = new URL(request.url).searchParams.get('ts');
    const items = db.notifications.filter((n) => !since || n.createdAt > since);
    return HttpResponse.json({ items });
  }),

  http.post(url('/notifications/:id/read'), ({ params }) => {
    const notification = db.notifications.find((n) => n.id === params.id);
    if (notification) notification.unread = false;
    return new HttpResponse(null, { status: 200 });
  }),

  // ---- Volunteer applications ----
  http.post(url('/auth/register/volunteer-application'), async ({ request }) => {
    const body = (await request.json()) as { email: string; fullName: string; barLicenseNumber: string; city: string };
    const emailTaken =
      db.users.some((u) => u.email === body.email) ||
      db.volunteerApplications.some((a) => a.email === body.email);
    if (emailTaken) {
      return HttpResponse.json(
        { code: 'VALIDATION_FAILED', message: 'An account or application already exists for this email.' },
        { status: 409 },
      );
    }
    const application: VolunteerApplication = {
      id: nextId('app'),
      fullName: body.fullName,
      email: body.email,
      barLicenseNumber: body.barLicenseNumber,
      primaryDomain: null,
      city: body.city,
      status: 'pending',
      submittedAt: '2026-07-13T12:00:00.000Z',
    };
    db.volunteerApplications.push(application);
    return new HttpResponse(null, { status: 201 });
  }),

  http.get(url('/applications'), () => HttpResponse.json({ items: db.volunteerApplications })),

  http.post(url('/applications/:id/approve'), ({ params }) => {
    const application = db.volunteerApplications.find((a) => a.id === params.id);
    if (!application) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Application not found' }, { status: 404 });
    application.status = 'approved';
    return HttpResponse.json(application);
  }),

  http.post(url('/applications/:id/reject'), ({ params }) => {
    const application = db.volunteerApplications.find((a) => a.id === params.id);
    if (!application) return HttpResponse.json({ code: 'NOT_FOUND', message: 'Application not found' }, { status: 404 });
    application.status = 'rejected';
    return HttpResponse.json(application);
  }),

  // ---- Reports ----
  http.get(url('/reports/case-volume'), () => HttpResponse.json({ items: fixtures.reports.caseVolume })),
  http.get(url('/reports/resolution-time'), () => HttpResponse.json({ items: fixtures.reports.resolutionTime })),
  http.get(url('/reports/outcomes'), () => HttpResponse.json({ items: fixtures.reports.outcomes })),
  http.get(url('/reports/utilisation'), () => HttpResponse.json({ items: fixtures.reports.utilisation })),
];
