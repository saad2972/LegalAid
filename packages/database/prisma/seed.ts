import * as argon2 from 'argon2';
import { PrismaClient } from '../src';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123';
const ADMIN_EMAIL = 'admin@legalaid.demo';

// Every other user (supervisors, volunteers, citizens) is created manually
// through the real app from here on — the admin account below is the only
// seed data, so there's nothing else to go stale relative to the running
// system (no fixture cities/domains that can drift from what the app itself
// generates at signup time).
async function main() {
  const passwordHash = await argon2.hash(DEMO_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: ADMIN_EMAIL },
    update: {},
    create: {
      email: ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      name: 'Admin',
    },
  });

  console.log('\nSeed complete. One admin account exists — create every other user from the app.\n');
  console.log(`  Email:    ${admin.email}`);
  console.log(`  Password: ${DEMO_PASSWORD}\n`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
