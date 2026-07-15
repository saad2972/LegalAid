import type {
  User,
  Case,
  Message,
  CaseDocument,
  Appointment,
  Letter,
  AppNotification,
  ReportsData,
  VolunteerApplication,
} from '@/types';

export const CITIES = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta'];

export const users: Record<'citizen' | 'volunteer' | 'supervisor' | 'admin', User> = {
  citizen: { id: 'u-citizen-1', name: 'Sarah Chen', email: 'sarah@citizen.test', role: 'citizen' },
  volunteer: {
    id: 'u-vol-1',
    name: 'James Okafor',
    email: 'james@volunteer.test',
    role: 'volunteer',
    assignedDomains: ['family', 'tenancy'],
    assignedCity: 'City A',
  },
  supervisor: { id: 'u-sup-1', name: 'Maria Santos', email: 'maria@supervisor.test', role: 'supervisor' },
  admin: { id: 'u-admin-1', name: 'Alex Kim', email: 'alex@admin.test', role: 'admin' },
};

const LETTER_SECTION_HEADINGS = [
  { key: 'introduction', heading: 'Introduction' },
  { key: 'background', heading: 'Background' },
  { key: 'legal_position', heading: 'Legal Position' },
  { key: 'recommended_action', heading: 'Recommended Action' },
  { key: 'next_steps', heading: 'Next Steps' },
  { key: 'disclaimer', heading: 'Disclaimer', readOnly: true },
];

function emptyLetterSections(): Letter['sections'] {
  return LETTER_SECTION_HEADINGS.map((section) => ({
    ...section,
    content:
      section.key === 'disclaimer'
        ? 'This letter is provided by a volunteer through LegalAid and does not constitute formal legal representation. For urgent matters, please seek independent legal advice.'
        : '',
  }));
}

export const cases: Case[] = [
  {
    id: 'case-1',
    title: 'Eviction notice dispute',
    description:
      'My landlord gave me a 7-day eviction notice without proper cause. I have been a tenant for 3 years and always paid rent on time.',
    status: 'NEW',
    domain: 'tenancy',
    urgency: 'high',
    city: 'City A',
    citizenName: 'Sarah Chen',
    classification: undefined,
    stateHistory: [
      { id: 'h-1', status: 'NEW', actorName: 'Sarah Chen', timestamp: '2026-07-13T09:00:00.000Z', reason: 'Case submitted' },
    ],
    createdAt: '2026-07-13T09:00:00.000Z',
    updatedAt: '2026-07-13T09:00:00.000Z',
    version: 1,
  },
  {
    id: 'case-2',
    title: 'Wrongful termination inquiry',
    description: 'I was let go from my job two days after reporting a safety violation. I believe this was retaliatory.',
    status: 'TRIAGED',
    domain: 'employment',
    urgency: 'medium',
    city: 'City A',
    citizenName: 'Priya Nair',
    classification: { status: 'triaged', confidence: 87, rationale: 'Matched employment retaliation keywords with high confidence.' },
    stateHistory: [
      { id: 'h-2', status: 'NEW', actorName: 'Priya Nair', timestamp: '2026-07-11T14:00:00.000Z' },
      { id: 'h-3', status: 'TRIAGED', actorName: 'AI Classifier', timestamp: '2026-07-11T14:00:05.000Z', reason: 'Auto-triaged as Employment · Medium urgency' },
    ],
    createdAt: '2026-07-11T14:00:00.000Z',
    updatedAt: '2026-07-11T14:00:05.000Z',
    version: 1,
  },
  {
    id: 'case-3',
    title: 'Custody arrangement modification',
    description: 'I need help modifying my current custody arrangement due to a change in work schedule.',
    status: 'ASSIGNED',
    domain: 'family',
    urgency: 'medium',
    city: 'City A',
    citizenName: 'Diego Ramirez',
    assignedVolunteerName: 'James Okafor',
    assignedVolunteerId: 'u-vol-1',
    classification: { status: 'triaged', confidence: 91 },
    stateHistory: [
      { id: 'h-4', status: 'NEW', actorName: 'Diego Ramirez', timestamp: '2026-07-09T10:00:00.000Z' },
      { id: 'h-5', status: 'TRIAGED', actorName: 'AI Classifier', timestamp: '2026-07-09T10:00:05.000Z' },
      { id: 'h-6', status: 'ASSIGNED', actorName: 'James Okafor', timestamp: '2026-07-10T08:30:00.000Z', reason: 'Claimed from queue' },
    ],
    createdAt: '2026-07-09T10:00:00.000Z',
    updatedAt: '2026-07-10T08:30:00.000Z',
    version: 2,
  },
  {
    id: 'case-4',
    title: 'Visa renewal denial appeal',
    description: 'My work visa renewal was denied and I need to understand my appeal options before my current visa expires.',
    status: 'IN_PROGRESS',
    domain: 'immigration',
    urgency: 'high',
    city: 'City B',
    citizenName: 'Wei Zhang',
    assignedVolunteerName: 'James Okafor',
    assignedVolunteerId: 'u-vol-1',
    classification: { status: 'needs_review', confidence: 52, rationale: 'Low-confidence match between immigration appeal and general administrative categories.' },
    stateHistory: [
      { id: 'h-7', status: 'NEW', actorName: 'Wei Zhang', timestamp: '2026-07-05T11:00:00.000Z' },
      { id: 'h-8', status: 'TRIAGED', actorName: 'Maria Santos', timestamp: '2026-07-05T15:00:00.000Z', reason: 'Manually triaged — low AI confidence' },
      { id: 'h-9', status: 'ASSIGNED', actorName: 'James Okafor', timestamp: '2026-07-06T09:00:00.000Z' },
      { id: 'h-10', status: 'IN_PROGRESS', actorName: 'James Okafor', timestamp: '2026-07-06T09:15:00.000Z', reason: 'Started work — first message sent' },
    ],
    createdAt: '2026-07-05T11:00:00.000Z',
    updatedAt: '2026-07-06T09:15:00.000Z',
    version: 4,
  },
  {
    id: 'case-5',
    title: 'Security deposit not returned',
    description: 'My former landlord has not returned my security deposit 45 days after I moved out, well past the legal limit.',
    status: 'AWAITING_CITIZEN',
    domain: 'tenancy',
    urgency: 'low',
    city: 'City A',
    citizenName: 'Sarah Chen',
    assignedVolunteerName: 'James Okafor',
    assignedVolunteerId: 'u-vol-1',
    classification: { status: 'triaged', confidence: 95 },
    stateHistory: [
      { id: 'h-11', status: 'NEW', actorName: 'Sarah Chen', timestamp: '2026-06-28T09:00:00.000Z' },
      { id: 'h-12', status: 'TRIAGED', actorName: 'AI Classifier', timestamp: '2026-06-28T09:00:05.000Z' },
      { id: 'h-13', status: 'ASSIGNED', actorName: 'James Okafor', timestamp: '2026-06-29T10:00:00.000Z' },
      { id: 'h-14', status: 'IN_PROGRESS', actorName: 'James Okafor', timestamp: '2026-06-29T10:05:00.000Z' },
      { id: 'h-15', status: 'AWAITING_CITIZEN', actorName: 'James Okafor', timestamp: '2026-07-01T13:00:00.000Z', reason: 'Requested move-out photos from citizen' },
    ],
    createdAt: '2026-06-28T09:00:00.000Z',
    updatedAt: '2026-07-01T13:00:00.000Z',
    version: 5,
  },
  {
    id: 'case-6',
    title: 'Unpaid overtime wages',
    description: 'My employer has not paid me for overtime hours worked over the past three months.',
    status: 'RESOLVED',
    domain: 'employment',
    urgency: 'medium',
    city: 'City B',
    citizenName: 'Fatima Al-Sayed',
    assignedVolunteerName: 'James Okafor',
    assignedVolunteerId: 'u-vol-1',
    classification: { status: 'triaged', confidence: 89 },
    stateHistory: [
      { id: 'h-16', status: 'NEW', actorName: 'Fatima Al-Sayed', timestamp: '2026-06-01T09:00:00.000Z' },
      { id: 'h-17', status: 'TRIAGED', actorName: 'AI Classifier', timestamp: '2026-06-01T09:00:05.000Z' },
      { id: 'h-18', status: 'ASSIGNED', actorName: 'James Okafor', timestamp: '2026-06-02T09:00:00.000Z' },
      { id: 'h-19', status: 'IN_PROGRESS', actorName: 'James Okafor', timestamp: '2026-06-02T09:10:00.000Z' },
      { id: 'h-20', status: 'RESOLVED', actorName: 'Maria Santos', timestamp: '2026-06-20T16:00:00.000Z', reason: 'Outcome confirmed — favourable settlement reached' },
    ],
    createdAt: '2026-06-01T09:00:00.000Z',
    updatedAt: '2026-06-20T16:00:00.000Z',
    version: 6,
  },
  {
    id: 'case-7',
    title: 'Neighbour boundary dispute',
    description: 'A dispute with my neighbour over a fence boundary that has escalated over the past year.',
    status: 'CLOSED',
    domain: 'other',
    urgency: 'low',
    city: 'City C',
    citizenName: 'Tom Nguyen',
    classification: { status: 'fallback' },
    stateHistory: [
      { id: 'h-21', status: 'NEW', actorName: 'Tom Nguyen', timestamp: '2026-05-01T09:00:00.000Z' },
      { id: 'h-22', status: 'TRIAGED', actorName: 'Maria Santos', timestamp: '2026-05-01T12:00:00.000Z', reason: 'AI unavailable — manually triaged' },
      { id: 'h-23', status: 'CLOSED', actorName: 'Maria Santos', timestamp: '2026-05-10T09:00:00.000Z', reason: 'Outside LegalAid scope — referred to mediation service' },
    ],
    createdAt: '2026-05-01T09:00:00.000Z',
    updatedAt: '2026-05-10T09:00:00.000Z',
    version: 3,
  },
];

export const messages: Message[] = [
  { id: 'm-1', caseId: 'case-4', authorUserId: 'u-vol-1', authorName: 'James Okafor', body: 'Hi Wei, I’ve reviewed your case and I’m looking into your appeal options.', isInternal: false, createdAt: '2026-07-06T09:20:00.000Z' },
  { id: 'm-2', caseId: 'case-4', authorUserId: 'u-citizen-2', authorName: 'Wei Zhang', body: 'Thank you so much. My visa expires in 3 weeks so I’m quite anxious.', isInternal: false, createdAt: '2026-07-06T10:05:00.000Z' },
  { id: 'm-3', caseId: 'case-4', authorUserId: 'u-vol-1', authorName: 'James Okafor', body: 'Noted — flagging this as high urgency given the timeline. Checking with my supervisor on appeal precedent.', isInternal: true, createdAt: '2026-07-06T10:10:00.000Z' },
  { id: 'm-4', caseId: 'case-4', authorUserId: 'u-sup-1', authorName: 'Maria Santos', body: 'Reviewed — the appeal window is 30 days from denial, so there is time. I can share a template appeal letter.', isInternal: true, createdAt: '2026-07-06T11:00:00.000Z' },
  { id: 'm-5', caseId: 'case-4', authorUserId: 'u-vol-1', authorName: 'James Okafor', body: 'Good news — you have a 30 day appeal window, which gives us time to prepare a strong case together.', isInternal: false, createdAt: '2026-07-06T11:15:00.000Z' },
];

// Field names/shapes mirror the real backend's DocumentDto exactly (see
// packages/shared/src/dto/document.dto.ts) so these MSW fixtures stay in
// sync with what apps/web/src/types#CaseDocument expects.
export const documents: CaseDocument[] = [
  {
    id: 'doc-1',
    caseId: 'case-4',
    uploaderUserId: 'u-citizen-2',
    filenameOriginal: 'visa-denial-letter.pdf',
    docType: 'court_letter',
    createdAt: '2026-07-05T11:30:00.000Z',
    extractionStatus: 'success',
    aiSummary: {
      summaryBullets: [
        'Visa renewal denied due to incomplete employment verification.',
        'Appeal must be filed within 30 days of the denial date.',
      ],
      deadlines: [{ date: '2026-08-04', description: 'Appeal filing deadline' }],
      urgentActionRequired: true,
      confidence: 0.86,
    },
    sizeBytes: 482_133,
    mimeType: 'application/pdf',
  },
  {
    id: 'doc-2',
    caseId: 'case-4',
    uploaderUserId: 'u-citizen-2',
    filenameOriginal: 'employment-verification.jpg',
    docType: 'other',
    createdAt: '2026-07-05T11:32:00.000Z',
    extractionStatus: 'pending',
    aiSummary: null,
    sizeBytes: 1_204_000,
    mimeType: 'image/jpeg',
  },
  {
    id: 'doc-3',
    caseId: 'case-3',
    uploaderUserId: 'u-citizen-1',
    filenameOriginal: 'custody-agreement-2024.pdf',
    docType: 'contract',
    createdAt: '2026-07-09T10:30:00.000Z',
    extractionStatus: 'failed',
    aiSummary: null,
    sizeBytes: 892_441,
    mimeType: 'application/pdf',
  },
  {
    id: 'doc-4',
    caseId: 'case-1',
    uploaderUserId: 'u-citizen-1',
    filenameOriginal: 'eviction-notice.pdf',
    docType: 'court_letter',
    createdAt: '2026-07-13T09:05:00.000Z',
    extractionStatus: 'success',
    aiSummary: {
      summaryBullets: [
        '7-day eviction notice issued citing "lease violation" without specifics.',
        'Tenant has resided in the unit for 3 years with no prior notices on file.',
        'Eviction effective: 2026-07-20.',
      ],
      deadlines: [{ date: '2026-07-20', description: 'Eviction effective date' }],
      urgentActionRequired: true,
      confidence: 0.91,
    },
    sizeBytes: 331_902,
    mimeType: 'application/pdf',
  },
];

// Field names/shapes mirror the real backend's AppointmentDto exactly (see
// packages/shared/src/dto/appointment.dto.ts) — no counterpartyName field.
export const appointments: Appointment[] = [
  {
    id: 'appt-1',
    caseId: 'case-3',
    volunteerId: 'u-vol-1',
    citizenId: 'u-citizen-1',
    startsAt: '2026-07-18T15:00:00.000Z',
    endsAt: '2026-07-18T15:30:00.000Z',
    durationMinutes: 30,
    status: 'confirmed',
    notes: null,
    createdAt: '2026-07-10T09:00:00.000Z',
  },
  {
    id: 'appt-2',
    caseId: 'case-4',
    volunteerId: 'u-vol-1',
    citizenId: 'u-citizen-2',
    startsAt: '2026-07-15T10:00:00.000Z',
    endsAt: '2026-07-15T10:45:00.000Z',
    durationMinutes: 45,
    status: 'pending',
    notes: null,
    createdAt: '2026-07-10T09:00:00.000Z',
  },
  {
    id: 'appt-3',
    caseId: 'case-5',
    volunteerId: 'u-vol-1',
    citizenId: 'u-citizen-1',
    startsAt: '2026-07-02T09:00:00.000Z',
    endsAt: '2026-07-02T09:30:00.000Z',
    durationMinutes: 30,
    status: 'completed',
    notes: null,
    createdAt: '2026-06-28T09:00:00.000Z',
  },
  {
    id: 'appt-4',
    caseId: 'case-6',
    volunteerId: 'u-vol-1',
    citizenId: 'u-citizen-1',
    startsAt: '2026-06-10T14:00:00.000Z',
    endsAt: '2026-06-10T14:30:00.000Z',
    durationMinutes: 30,
    status: 'cancelled',
    notes: null,
    createdAt: '2026-06-05T09:00:00.000Z',
  },
];

export const letters: Letter[] = [
  {
    id: 'letter-1',
    caseId: 'case-6',
    status: 'sent',
    sections: LETTER_SECTION_HEADINGS.map((section) => ({
      ...section,
      content:
        section.key === 'introduction'
          ? 'This letter summarises the advisory support provided regarding unpaid overtime wages.'
          : section.key === 'disclaimer'
            ? 'This letter is provided by a volunteer through LegalAid and does not constitute formal legal representation.'
            : `${section.heading} content for the resolved overtime wages case.`,
    })),
    aiGenerated: true,
    aiModel: 'claude-haiku-4-5',
    aiPromptVersion: '3',
    approvedAt: '2026-06-19T16:00:00.000Z',
    approvedByName: 'James Okafor',
  },
  {
    id: 'letter-2',
    caseId: 'case-4',
    status: 'draft',
    sections: emptyLetterSections(),
    aiGenerated: false,
  },
];

export const notifications: AppNotification[] = [
  { id: 'notif-1', type: 'case_assigned', title: 'You were assigned a new case', preview: 'Visa renewal denial appeal', createdAt: '2026-07-13T08:00:00.000Z', unread: true, href: '/cases/case-4' },
  { id: 'notif-2', type: 'message_new', title: 'New message from Wei Zhang', preview: 'Thank you so much. My visa expires in 3 weeks...', createdAt: '2026-07-06T10:05:00.000Z', unread: true, href: '/cases/case-4?tab=messages' },
  { id: 'notif-3', type: 'document_uploaded', title: 'Document uploaded', preview: 'employment-verification.jpg', createdAt: '2026-07-05T11:32:00.000Z', unread: false, href: '/cases/case-4?tab=documents' },
  { id: 'notif-4', type: 'appointment_reminder', title: 'Upcoming appointment', preview: 'Tomorrow at 3:00pm with James Okafor', createdAt: '2026-07-17T09:00:00.000Z', unread: false, href: '/cases/case-3?tab=appointments' },
  { id: 'notif-5', type: 'case_assigned', title: 'Case reassigned to you', preview: 'Custody arrangement modification', createdAt: '2026-07-10T08:30:00.000Z', unread: false, href: '/cases/case-3' },
];

export const reports: ReportsData = {
  caseVolume: [
    { label: 'Family', value: 34 },
    { label: 'Tenancy', value: 52 },
    { label: 'Employment', value: 41 },
    { label: 'Immigration', value: 27 },
    { label: 'Other', value: 12 },
  ],
  resolutionTime: [
    { label: 'Jan', value: 18 },
    { label: 'Feb', value: 16 },
    { label: 'Mar', value: 14 },
    { label: 'Apr', value: 15 },
    { label: 'May', value: 12 },
    { label: 'Jun', value: 11 },
  ],
  outcomes: [
    { label: 'Favourable', value: 61 },
    { label: 'Unfavourable', value: 19 },
    { label: 'Withdrawn', value: 12 },
    { label: 'Other', value: 8 },
  ],
  utilisation: [
    { label: 'Jan', utilised: 32, capacity: 50 },
    { label: 'Feb', utilised: 38, capacity: 50 },
    { label: 'Mar', utilised: 41, capacity: 55 },
    { label: 'Apr', utilised: 45, capacity: 55 },
    { label: 'May', utilised: 48, capacity: 60 },
    { label: 'Jun', utilised: 52, capacity: 60 },
  ],
};

export const volunteerApplications: VolunteerApplication[] = [
  {
    id: 'app-1',
    fullName: 'Noor Haddad',
    email: 'noor.haddad@example.test',
    barLicenseNumber: 'BAR-88213',
    primaryDomain: 'immigration',
    city: 'city-a',
    status: 'pending',
    submittedAt: '2026-07-10T14:00:00.000Z',
  },
  {
    id: 'app-2',
    fullName: 'Liam Fitzgerald',
    email: 'liam.fitzgerald@example.test',
    barLicenseNumber: 'BAR-40217',
    primaryDomain: 'tenancy',
    city: 'city-b',
    status: 'pending',
    submittedAt: '2026-07-11T09:30:00.000Z',
  },
  {
    id: 'app-3',
    fullName: 'Ade Okonkwo',
    email: 'ade.okonkwo@example.test',
    barLicenseNumber: 'BAR-55902',
    primaryDomain: 'employment',
    city: 'city-a',
    status: 'approved',
    submittedAt: '2026-07-05T11:00:00.000Z',
  },
];

export const fixtures = {
  users,
  cases,
  messages,
  documents,
  appointments,
  letters,
  notifications,
  reports,
  cities: CITIES,
  volunteerApplications,
};
