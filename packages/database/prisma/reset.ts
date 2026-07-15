import { PrismaClient } from '../src';

const prisma = new PrismaClient();

// Wipes every table except the schema itself, so the app can start fresh with
// only the seeded admin account (run `pnpm db:seed` right after this). Uses
// TRUNCATE ... CASCADE so FK order doesn't matter and identity sequences reset.
const TABLES = [
  'audit_log',
  'invite_tokens',
  'volunteer_applications',
  'refresh_tokens',
  'notifications',
  'ai_interaction_log',
  'advisory_letters',
  'volunteer_availability',
  'appointments',
  'document_access_log',
  'documents',
  'message_reads',
  'messages',
  'case_state_history',
  'cases',
  'users',
];

async function main() {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(', ')} CASCADE;`);
  console.log(`\nTruncated ${TABLES.length} tables. Run "pnpm db:seed" now to recreate the admin account.\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
